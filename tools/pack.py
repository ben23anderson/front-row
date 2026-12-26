# Packs the renders in out2/ into the pictures the game loads. Usage: pack.py <renders folder> <art folder> [pairing ...]
import sys,os,glob
import numpy as np
from PIL import Image
CELL_W,CELL_H,ACROSS,FRAMES=280,880,9,18

def data_picture(path):
    """Red: how much dress. On the dress, green holds stripes and dots, blue flowers. On the face, green is makeup, blue its kind."""
    m=np.array(Image.open(path+'_m.png').convert('RGBA')).astype(float); p=np.array(Image.open(path+'_p.png').convert('RGBA')).astype(float)
    alpha=m[...,3:]/255; cloth=m[...,0]; cloth[cloth<6]=0; p=p[...,:3]
    out=np.zeros(p.shape,np.uint8); on=cloth>0
    q=lambda v:np.round(v/17).astype(np.uint8)
    out[...,0]=np.where(on,cloth,0)
    out[...,1]=np.where(on,(q(p[...,0])<<4)|q(p[...,1]),p.max(-1)); out[...,2]=np.where(on,(p[...,2]//8)*8,(p.argmax(-1)+1)*80)
    out[~on&(p.max(-1)<4)]=0
    return Image.fromarray(out)

renders,art=sys.argv[1:3]; os.makedirs(art,exist_ok=True)
for folder in [os.path.join(renders,n) for n in sys.argv[3:]] or sorted(glob.glob(renders+'/*')):
    name=os.path.basename(folder)
    if not os.path.exists(folder+'/close_p.png'): continue
    sheet=Image.new('RGBA',(CELL_W*ACROSS,CELL_H*2)); info=Image.new('RGB',sheet.size); lo,hi=999,0; x0=(440-CELL_W)//2
    for i in range(FRAMES):
        f=folder+'/w%02d'%i; at=(i%ACROSS*CELL_W,i//ACROSS*CELL_H)
        a=Image.open(f+'.png').convert('RGBA'); cols=np.where((np.array(a)[...,3]>8).any(0))[0]; lo,hi=min(lo,cols[0]),max(hi,cols[-1])
        sheet.paste(a.crop((x0,0,x0+CELL_W,CELL_H)),at); info.paste(data_picture(f).crop((x0,0,x0+CELL_W,CELL_H)),at)
        if i==7:
            sheet_7=a.crop((x0,0,x0+CELL_W,CELL_H)); info_7=data_picture(f).crop((x0,0,x0+CELL_W,CELL_H))
    if lo<x0 or hi>=x0+CELL_W: print('WARNING',name,'is wider than its cell:',lo,hi)
    save=lambda im,n,**k:im.save(os.path.join(art,name+n+'.webp'),method=5,**k)
    save(sheet,'',quality=86); save(info,'_map',lossless=True)
    save(sheet_7.resize((CELL_W//2,CELL_H//2),Image.LANCZOS),'_thumb',quality=86); save(info_7.resize((CELL_W//2,CELL_H//2),Image.NEAREST),'_thumb_map',lossless=True)
    save(Image.open(folder+'/close.png').convert('RGBA'),'_close',quality=90); save(data_picture(folder+'/close'),'_close_map',lossless=True)
    print(name,lo,hi,sum(os.path.getsize(f) for f in glob.glob(os.path.join(art,name+'*')))//1024,'KB')
