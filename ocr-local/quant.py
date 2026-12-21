from onnxruntime.quantization import quantize_dynamic, QuantType
import os, gzip
quantize_dynamic('/tmp/ocrbench/latin_rec.onnx',
  '/home/hatch/workspace/scheda-dnd-interattiva/ocr-local/latin-rec-int8.onnx',
  weight_type=QuantType.QInt8)
p='/home/hatch/workspace/scheda-dnd-interattiva/ocr-local/latin-rec-int8.onnx'
print(os.path.getsize(p), len(gzip.compress(open(p,'rb').read(),9)))
import onnxruntime as ort, numpy as np
from PIL import Image
sess=ort.InferenceSession(p,providers=['CPUExecutionProvider'])
im=Image.open('/home/hatch/workspace/user/files/1000059795_2_mc7k.jpg').convert('RGB').crop((330,470,1340,585))
w,h=im.size; W=max(320,int(round(48*w/h)))
arr=np.asarray(im.resize((W,48),Image.BILINEAR)).astype(np.float32)[:,:,::-1]
arr=((arr/255-0.5)/0.5).transpose(2,0,1)[None]
out=sess.run(None,{sess.get_inputs()[0].name:arr})[0]
print(out.shape, out[0].argmax(1))
