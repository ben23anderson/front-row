# Packs the renders into the pictures the game loads. Usage: pack.py <renders folder> <art folder>
# Bodies and heads are packed separately. The game puts them together, so every dress fits every model.
import sys,os,glob
import numpy as np
from PIL import Image
CELL_W,CELL_H,ACROSS,FRAMES=280,880,9,18
HEAD_X,HEAD_W,HEAD_H=88,264,318

def load(path): return np.array(Image.open(path+'.png').convert('RGBA')).astype(float)
def body_map(path):
    """Red: how much dress. Green holds stripes and dots, blue flowers."""
    m,p=load(path+'_m'),load(path+'_p'); cloth=m[...,0]*(m[...,3]>0); cloth[cloth<6]=0; on=cloth>0; q=lambda v:np.round(v/17).astype(np.uint8)
    out=np.zeros(p.shape[:2]+(3,),np.uint8); out[...,0]=cloth; out[...,1]=np.where(on,(q(p[...,0])<<4)|q(p[...,1]),0); out[...,2]=np.where(on,(p[...,2]//8)*8,0); return Image.fromarray(out)
def head_map(path):
    """Green: how much makeup. Blue: 80 lips, 160 eyeshadow, 240 blush."""
    p=load(path+'_p')[...,:3]; out=np.zeros(p.shape,np.uint8); out[...,1]=p.max(-1); out[...,2]=(p.argmax(-1)+1)*80; out[p.max(-1)<4]=0; return Image.fromarray(out)

renders,art=sys.argv[1:3]; os.makedirs(art,exist_ok=True)
for folder in sorted(glob.glob(renders+'/*')):
    name=os.path.basename(folder); body=name.startswith('body'); info_of=body_map if body else head_map
    if not all(os.path.exists(folder+'/w%02d_p.png'%i) for i in range(FRAMES)) or not os.path.exists(folder+'/close_p.png'): print('skipped',name); continue
    x0,w,h=((440-CELL_W)//2,CELL_W,CELL_H) if body else (HEAD_X,HEAD_W,HEAD_H)
    sheet=Image.new('RGBA',(w*ACROSS,h*2)); info=Image.new('RGB',sheet.size); box=(x0,0,x0+w,h)
    for i in range(FRAMES):
        f=folder+'/w%02d'%i; at=(i%ACROSS*w,i//ACROSS*h); a=Image.open(f+'.png').convert('RGBA')
        cols=np.where((np.array(a)[...,3]>8).any(0))[0]
        if cols[0]<x0 or cols[-1]>=x0+w: print('WARNING',name,i,'is wider than its cell:',cols[0],cols[-1])
        sheet.paste(a.crop(box),at); info.paste(info_of(f).crop(box),at)
    save=lambda im,n,**k:im.save(os.path.join(art,name+n+'.webp'),method=5,**k)
    save(sheet,'',quality=86); save(info,'_map',lossless=True)
    save(Image.open(folder+'/close.png').convert('RGBA'),'_close',quality=90); save(info_of(folder+'/close'),'_close_map',lossless=True)
    tint=''
    if not body: tint=' skin: ['+', '.join('%.2f'%(float(v)**(1/2.2)) for v in open(folder+'/skin.txt').read().split())+']'
    print(name,sum(os.path.getsize(f) for f in glob.glob(os.path.join(art,name+'*')))//1024,'KB',tint)
