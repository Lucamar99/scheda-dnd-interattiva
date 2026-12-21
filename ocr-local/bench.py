import time, yaml, numpy as np
from PIL import Image, ImageDraw, ImageFont
import onnxruntime as ort

cfg = yaml.safe_load(open('/tmp/ocrbench/inference.yml'))
chars = cfg['PostProcess']['character_dict']
print('dict len', len(chars), 'space in dict:', ' ' in chars)
sess = ort.InferenceSession('/tmp/ocrbench/latin_rec.onnx', providers=['CPUExecutionProvider'])
print('input', sess.get_inputs()[0].name, sess.get_inputs()[0].shape)
print('output', sess.get_outputs()[0].name, sess.get_outputs()[0].shape)

def recognize(img):
    # img: PIL grayscale-ish; Paddle RecResizeImg eval: h=48, w by ratio, pad right white to >=320? use dynamic width
    w, h = img.size
    ratio = w / h
    W = max(320, int(48 * ratio))
    W = min(W, 3200)
    resized = img.resize((min(W, int(48*ratio)) if ratio*48>10 else W, 48), Image.BILINEAR)
    canvas = Image.new('RGB', (W, 48), (255,255,255))
    canvas.paste(resized.convert('RGB'), (0,0))
    arr = np.asarray(canvas).astype(np.float32)[:, :, ::-1]  # BGR
    arr = (arr/255.0 - 0.5)/0.5
    arr = arr.transpose(2,0,1)[None]
    t0=time.time()
    out = sess.run(None, {sess.get_inputs()[0].name: arr})[0]
    dt=(time.time()-t0)*1000
    # out [1,T,C] probs or logits
    idx = out[0].argmax(axis=1)
    conf = out[0].max(axis=1)
    text, probs, prev = '', [], -1
    for i,p in zip(idx, conf):
        if i != prev and i != 0:
            text += chars[i-1] if i-1 < len(chars) else '?'
            probs.append(float(p))
        prev = i
    return text, (sum(probs)/len(probs) if probs else 0), dt, out.shape

im = Image.open('/home/hatch/workspace/user/files/1000059795_2_mc7k.jpg').convert('RGB')
crop = im.crop((330,470,1340,585))
crop.save('/home/hatch/workspace/scheda-dnd-interattiva/ocr-local/crop-luca.png')
print('luca crop:', recognize(crop))
# binarized: blue ink -> black on white
g = crop.convert('L').point(lambda v: 0 if v < 160 else 255)
print('luca bin :', recognize(g.convert('RGB')))

import glob
fonts = glob.glob('/usr/share/fonts/**/*.ttf', recursive=True)
print('fonts', [f.split('/')[-1] for f in fonts][:20])
samples = ["Palla di Fuoco", "Mira Valombra", "Cura Ferite", "l'incantesimo è pronto",
           "Dardo Incantato", "Forza 16", "CD 15", "+7", "1.250 monete d'oro",
           "Scudo della Fede", "Velocità 9 m", "perché così"]
for fp in fonts[:0]:
    pass
# use DejaVu if present else default
fp = next((f for f in fonts if 'DejaVuSans' in f and 'Bold' not in f and 'Oblique' not in f), None)
print('font', fp)
for s in samples:
    img = Image.new('RGB', (900, 90), 'white')
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(fp, 54) if fp else ImageFont.load_default()
    d.text((10,15), s, fill='black', font=font)
    bbox = img.convert('L').point(lambda v: 0 if v<160 else 255).getbbox()
    # getbbox on inverted needed; simple: crop by dark pixels
    a = np.asarray(img.convert('L')) < 160
    ys, xs = np.where(a)
    img2 = img.crop((max(0,xs.min()-8), max(0,ys.min()-8), xs.max()+8, ys.max()+8))
    print(repr(s), '->', recognize(img2))

print('--- width variants (no min-320 pad) ---')
def recognize2(img, minw=96, pad=6):
    w,h = img.size
    W = max(minw, int(round(48*w/h)))
    r = img.resize((W-2*pad if W>2*pad+10 else W, 48), Image.BILINEAR)
    canvas = Image.new('RGB',(W,48),(255,255,255)); canvas.paste(r.convert('RGB'),(pad,0))
    arr=np.asarray(canvas).astype(np.float32)[:,:,::-1]; arr=(arr/255-0.5)/0.5
    arr=arr.transpose(2,0,1)[None]
    t0=time.time(); out=sess.run(None,{sess.get_inputs()[0].name:arr})[0]; dt=(time.time()-t0)*1000
    idx=out[0].argmax(1); conf=out[0].max(1); text=''; probs=[]; prev=-1
    for i,p in zip(idx,conf):
        if i!=prev and i!=0:
            text += ' ' if i==len(chars)+1 else chars[i-1]; probs.append(float(p))
        prev=i
    return text.strip(), round(sum(probs)/len(probs),3) if probs else 0, round(dt), W
print('luca:', recognize2(crop))
for s in samples:
    img=Image.new('RGB',(900,90),'white'); d=ImageDraw.Draw(img)
    d.text((10,15),s,fill='black',font=ImageFont.truetype(fp,54))
    a=np.asarray(img.convert('L'))<160; ys,xs=np.where(a)
    img2=img.crop((max(0,xs.min()-8),max(0,ys.min()-8),xs.max()+8,ys.max()+8))
    print(repr(s),'->',recognize2(img2))
# italic = corsivo proxy, thick stroke
fpi='/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf'
for s in ["Mira Valombra","Palla di fuoco","l'incantesimo è pronto","Zappaterra","Cura ferite gravi"]:
    img=Image.new('RGB',(900,90),'white'); d=ImageDraw.Draw(img)
    d.text((10,15),s,fill='black',font=ImageFont.truetype(fpi,54),stroke_width=1)
    a=np.asarray(img.convert('L'))<160; ys,xs=np.where(a)
    img2=img.crop((max(0,xs.min()-8),max(0,ys.min()-8),xs.max()+8,ys.max()+8))
    print('italic',repr(s),'->',recognize2(img2))
