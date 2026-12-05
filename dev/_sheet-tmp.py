import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; W=int(sys.argv[2]); files=sys.argv[3:]
ims=[Image.open(f).convert('RGB') for f in files]
H=int(W*9/16); cols=2 if len(ims)>1 else 1; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(W*cols,H*rows),(0,0,0)); d=ImageDraw.Draw(sheet)
for i,(im,f) in enumerate(zip(ims,files)):
    im=im.resize((W,H)); sheet.paste(im,((i%cols)*W,(i//cols)*H))
    d.text(((i%cols)*W+6,(i//cols)*H+4),f.split('_vmr-')[-1].replace('.png',''),fill=(255,255,0))
sheet.save(out); print('sheet',out,sheet.size)
