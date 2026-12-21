import numpy as np
from PIL import Image
im = Image.open('/home/hatch/workspace/user/files/1000059795_2_mc7k.jpg').convert('RGB').crop((330,470,1340,585))
w,h = im.size; W = max(320, int(round(48*w/h)))
r = im.resize((W,48), Image.BILINEAR)
arr = np.asarray(r).astype(np.float32)[:,:,::-1]; arr=(arr/255-0.5)/0.5
arr.transpose(2,0,1).astype('<f4').tofile('/home/hatch/workspace/scheda-dnd-interattiva/ocr-local/tensor.bin')
print(W)
