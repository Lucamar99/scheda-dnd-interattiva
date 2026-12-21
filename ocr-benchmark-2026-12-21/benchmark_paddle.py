#!/usr/bin/env python3
"""Reproducible PP-OCR rec benchmark (CPU, not tablet). Requires: pip install onnxruntime pillow numpy pyyaml"""
import json, time, statistics, pathlib
import numpy as np, yaml
from PIL import Image, ImageDraw, ImageFont
import onnxruntime as ort

ROOT = pathlib.Path(__file__).parent
SRC = pathlib.Path.home()/"workspace/user/files/1000059795_2_mc7k.jpg"
CROPS = ROOT/"crops"; CROPS.mkdir(exist_ok=True)

def make_crops():
    im = Image.open(SRC).convert("RGB")
    # canvas approx in 2048x1280 screenshot; ink bbox via blue-dominance inside canvas
    canvas = im.crop((245,395,1785,775)); canvas.save(CROPS/"sample_canvas.png")
    a = np.asarray(canvas).astype(int)
    mask = (a[:,:,2] > 80) & (a[:,:,2] - a[:,:,0] > 40) & (a[:,:,2] - a[:,:,1] > 20)
    ys, xs = np.where(mask)
    print("ink bbox in canvas", xs.min(), ys.min(), xs.max(), ys.max())
    for name, pad in [("sample_tight",12),("sample_pad40",40)]:
        box=(max(0,xs.min()-pad),max(0,ys.min()-pad),min(canvas.width,xs.max()+pad),min(canvas.height,ys.max()+pad))
        canvas.crop(box).save(CROPS/f"{name}.png"); print(name, box)
    # cleaned: white bg, black where blue ink (simulates stroke canvas render, removes ruled lines)
    tight = canvas.crop((max(0,xs.min()-12),max(0,ys.min()-12),xs.max()+12,ys.max()+12))
    ta=np.asarray(tight).astype(int)
    m=(ta[:,:,2]>80)&(ta[:,:,2]-ta[:,:,0]>40)
    out=np.full((*m.shape,3),255,np.uint8); out[m]=[20,20,120]
    Image.fromarray(out).save(CROPS/"sample_clean_blue.png")
    out2=np.full((*m.shape,3),255,np.uint8); out2[m]=[0,0,0]
    Image.fromarray(out2).save(CROPS/"sample_clean_black.png")

TEXTS = [
 "OTTO \"SVENTOLA\" ZAPPATERRA",
 "Luca Bianchi", "Forza 18", "Destrezza +3", "Punti ferita 42/55",
 "Classe armatura 16", "Palla di fuoco", "Cura ferite gravi",
 "Perché l'elfo è già qui", "Città di Baldur", "José Ñoño",
 "Spada lunga +1", "1.250 monete d'oro", "Livello 5 — Mago",
 "Furtività 14", "Costituzione 15", "Iniziativa +2", "Slot incantesimo 3°",
]
def make_synth():
    fonts=[("/usr/share/fonts/truetype/liberation/LiberationSans-Italic.ttf","italic"),
           ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf","sans")]
    meta=[]
    for fi,(fp,fn) in enumerate(fonts):
        for i,t in enumerate(TEXTS):
            f=ImageFont.truetype(fp,54)
            tmp=Image.new("RGB",(10,10),"white"); d=ImageDraw.Draw(tmp)
            bb=d.textbbox((0,0),t,font=f); w,h=bb[2]-bb[0]+32, bb[3]-bb[1]+28
            im=Image.new("RGB",(w,h),"white"); d=ImageDraw.Draw(im)
            d.text((16-bb[0],14-bb[1]),t,font=f,fill=(20,20,120))
            name=f"synth_{fn}_{i:02d}.png"; im.save(CROPS/name)
            meta.append({"file":name,"truth":t,"font":fn})
    (CROPS/"synth_meta.json").write_text(json.dumps(meta,ensure_ascii=False,indent=1))
    return meta

def load_dict(yml):
    d=yaml.safe_load(open(yml,encoding="utf-8"))
    return d["PostProcess"]["character_dict"], d

def preprocess(im, mode="dynamic", order="BGR"):
    # PP-OCR RecResizeImg: h=48, keep ratio, pad right with 0 after norm (=mid grey) in paddle; here pad white pre-norm variant tested separately
    h=48; ratio=im.width/im.height
    if mode=="fixed320": w=320
    elif mode=="fixed640": w=640
    elif mode=="dynamic": w=max(16,int(np.ceil(h*ratio)))
    elif mode=="dynamic320cap": w=min(320,max(16,int(np.ceil(h*ratio))))
    else: raise ValueError(mode)
    resized_w = min(w, max(1,int(np.ceil(h*ratio)))) if mode.startswith("fixed") else w
    r=im.resize((resized_w,h), Image.BILINEAR)
    canvas=Image.new("RGB",(w,h),(255,255,255)); canvas.paste(r,(0,0))
    a=np.asarray(canvas).astype(np.float32)
    if order=="BGR": a=a[:,:,::-1]
    a=(a/255.0-0.5)/0.5
    return a.transpose(2,0,1)[None].astype(np.float32)

def ctc_decode(logits, chars):
    # logits [1,T,V]; blank=0, class i -> chars[i-1], space appended if V=len+2
    vocab=["<blank>"]+list(chars)
    if logits.shape[2]==len(chars)+2: vocab.append(" ")
    idx=logits[0].argmax(-1)
    # PP-OCR ONNX rec output is already softmax probabilities (rows sum to 1)
    conf=logits[0].max(-1)
    out=[]; confs=[]; prev=-1
    for i,c in zip(idx,conf):
        if i!=0 and i!=prev and i<len(vocab): out.append(vocab[i]); confs.append(float(c))
        prev=i
    return "".join(out), (float(np.mean(confs)) if confs else 0.0), int(logits.shape[1]), int(logits.shape[2])

def run_model(name, onnx_path, yml_path, items):
    chars,cfg=load_dict(yml_path)
    so=ort.SessionOptions(); so.intra_op_num_threads=4
    t0=time.perf_counter(); sess=ort.InferenceSession(str(onnx_path),so,providers=["CPUExecutionProvider"]); load=time.perf_counter()-t0
    inp=sess.get_inputs()[0]; print(name,"input",inp.name,inp.shape,inp.type,"outputs",[(o.name,o.shape) for o in sess.get_outputs()],"dict",len(chars),"load_s",round(load,3))
    results=[]
    for mode in ["dynamic","fixed320","fixed640"]:
        for order in (["BGR"] if mode!="dynamic" else ["BGR","RGB"]):
            for it in items:
                im=Image.open(CROPS/it["file"]).convert("RGB")
                x=preprocess(im,mode,order)
                times=[]
                for _ in range(3):
                    t0=time.perf_counter(); y=sess.run(None,{inp.name:x})[0]; times.append((time.perf_counter()-t0)*1000)
                # some models output [1,T,V], others may need transpose check
                text,conf,T,V=ctc_decode(y,chars)
                results.append({"model":name,"mode":mode,"order":order,"file":it["file"],"truth":it["truth"],
                                "pred":text,"exact":text==it["truth"],"conf":round(conf,4),"T":T,"V":V,
                                "input_w":int(x.shape[3]),"ms_median":round(statistics.median(times),2)})
    return results

if __name__=="__main__":
    make_crops(); meta=make_synth()
    sample=[{"file":f,"truth":'OTTO "SVENTOLA" ZAPPATERRA'} for f in
            ["sample_tight.png","sample_pad40.png","sample_clean_blue.png","sample_clean_black.png","sample_canvas.png"]]
    allres=[]
    for name,onnx,yml in [("latin_PP-OCRv5_mobile_rec","assets/latin_PP-OCRv5_mobile_rec.onnx","assets/latin_PP-OCRv5_mobile_rec.yml"),
                          ("PP-OCRv6_tiny_rec","assets/PP-OCRv6_tiny_rec.onnx","assets/PP-OCRv6_tiny_rec.yml")]:
        allres+=run_model(name,ROOT/onnx,ROOT/yml,sample+meta)
    (ROOT/"results/paddle_results.json").write_text(json.dumps(allres,ensure_ascii=False,indent=1))
    # summary
    from collections import defaultdict
    g=defaultdict(list)
    for r in allres: g[(r["model"],r["mode"],r["order"],"sample" if r["file"].startswith("sample") else "synth")].append(r)
    for k,v in sorted(g.items()):
        print(k,"exact",sum(r["exact"] for r in v),"/",len(v),"ms_med",round(statistics.median([r["ms_median"] for r in v]),2))
    print("\nSAMPLE rows:")
    for r in allres:
        if r["file"].startswith("sample"): print(r["model"],r["mode"],r["order"],r["file"],repr(r["pred"]),r["conf"],r["ms_median"],"ms W",r["input_w"])
