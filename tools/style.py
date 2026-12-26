# Turns a scanned head into a softer, illustrated one: bigger calm eyes, painted skin and hair, smaller nose.
from model import *
import cv2
EYES=[(-.031,-.039,1.613),(.031,-.039,1.613)]
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def reshape(mesh,eye=1.28,head=1.07,bun=0):
    W=mesh.matrix_world; I=W.inverted()
    for v in mesh.data.vertices:
        c=W@v.co; p=c.copy()
        for ex,ey,ez in EYES:
            d=c-Vector((ex,ey,ez)); r=math.sqrt(d.x**2+(d.y*.8)**2+(d.z*1.15)**2); k=1-step(.014,.036,r)
            if k>0: p+=Vector((d.x*(eye-1)*.95+math.copysign(.0015,ex),d.y*(eye-1)*.55,d.z*(eye-1)*1.12))*k
        d=c-Vector((0,-.075,1.578)); k=1-step(.006,.03,math.sqrt(d.x**2+(d.y*.7)**2+(d.z*.75)**2)); p.x-=d.x*.24*k; p.y+=.0025*k      # a neater nose
        d=c-Vector((0,-.066,1.546)); k=1-step(.012,.034,math.sqrt((d.x*.8)**2+(d.y*.7)**2+(d.z*1.4)**2)); p.z+=d.z*.16*k; p.x-=d.x*.05*k  # fuller lips
        if c.y<.06: p.x*=1-.09*(1-step(1.52,1.585,c.z))*step(1.46,1.50,c.z)*(1-step(.0,.06,c.y))            # a finer jaw
        k=step(1.45,1.52,c.z); o=Vector((0,.045,1.49)); p=p+(p-o)*(head-1)*k
        p.z+=bun*step(.10,.16,c.y)*step(1.62,1.66,c.z)
        v.co=I@p
def soft(a,times,d,sc,ss):
    a=(np.clip(a,0,1)*255).astype(np.uint8)
    for _ in range(times): a=cv2.bilateralFilter(a,d,sc,ss)
    return a.astype(np.float32)/255
def eye_picture(a,color):
    h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); x=x/w; y=y/h; cx,cy=.2632,.9335; dx=x-cx; dy=y-cy; r=np.hypot(dx,dy); R=.0288
    m=lambda edge,s=.0011:np.clip((edge-r)/s+.5,0,1)[...,None]; c=np.array(color,np.float32); box=r<.052
    white=np.ones((h,w,3),np.float32)*np.array([.93,.90,.89]); white*=1-.30*np.clip((r-.030)/.03,0,1)[...,None]
    t=np.clip(dy/R,-1,1); iris=c*(.62+.55*np.clip(t,-.6,1))[...,None]; ang=np.arctan2(dy,dx); iris*=(1+.10*np.sin(ang*26)*np.clip((r-.011)/.006,0,1))[...,None]
    q=white*(1-m(R))+iris*m(R); ring=np.exp(-((r-R*.95)/.0026)**2)[...,None]; q=q*(1-ring*.72)+c*.12*ring*.72; q=q*(1-m(.0135))+np.array([.02,.015,.02])*m(.0135)
    for gx,gy,g,s in ((-.0095,-.0105,.0060,1),(.010,.010,.0032,.55)): k=np.clip((g-np.hypot(dx-gx,dy-gy))/.001+.5,0,1)[...,None]*s; q=q*(1-k)+k
    a[box]=q[box]; return a
def lash_line(a):
    # Dark painted line on the upper lid with a small wing, and a faint one below.
    h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); x=x/w; y=y/h
    for cx,s in ((.432,-1),(.568,1)):
        u=(x-cx)*s/.029; top=.2835-.0125*np.sqrt(np.clip(1-u*u,0,1))-.005*np.clip(u-.3,0,1.5); thick=.0016+.0022*np.clip(u+.4,0,1.4)
        k=np.clip(1.15-np.abs(y-top+thick*.35)/thick,0,1)*(np.abs(u)<1.12)*np.clip((1.16-np.abs(u))/.2,0,1); a=a*(1-k[...,None]*.92)+np.array([.05,.03,.035])*k[...,None]*.92
    return a
LUM=np.array([.3,.59,.11],np.float32)
def dye(c,hair,k,w=None):
    l=c@LUM; ref=np.average(l,weights=(k if w is None else w)+1e-6); b=np.full_like(l,ref) if w is not None else cv2.GaussianBlur(l.astype(np.float32),(0,0),14); v=np.clip(b/ref,.3,2)**.4*(1+np.clip((l-b)/ref*.35,-.22,.3)); q=np.array(hair,np.float32)*v[...,None]
    return c*(1-k[...,None])+np.clip(q,0,1)*k[...,None]
def split_lashes(mesh):
    W=mesh.matrix_world
    for k,m in enumerate(list(mesh.data.materials)):
        if 'opacity' not in m.name: continue
        n=m.copy(); n.name='opacity_lash'; mesh.data.materials.append(n); j=len(mesh.data.materials)-1
        for p in mesh.data.polygons:
            c=W@p.center
            if p.material_index==k and 1.595<c.z<1.628 and .010<abs(c.x)<.054 and -.053<c.y<-.034: p.material_index=j
        for x in n.node_tree.nodes:
            if x.type=='TEX_IMAGE': x.image=x.image.copy(); x.image.name='lash_color'
def paint(mesh,eye_color=(.42,.24,.12),hair=None,skin=None):
    for m in mesh.data.materials:
        t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
        for n in list(t.nodes):
            if n.type!='TEX_IMAGE' or 'color' not in n.image.name: continue
            i=n.image; i.scale(1024,1024) if i.size[0]>1024 else None; w,h=i.size; a=np.array(i.pixels[:],np.float32).reshape(h,w,4)[::-1].copy(); c=a[...,:3]
            if 'body' in m.name: c=soft(c,2,9,40,9)
            elif 'head' in m.name:
                y,x=np.mgrid[0:h,0:w]; s=soft(c,4,9,34,6); s=soft(s,2,13,16,10); k=np.clip(1.3-((np.abs(x/w-.5)/.24)**4+(np.abs(y/h-.36)/.25)**4),0,1)[...,None]; k=np.maximum(k,np.clip((y/h-.5)/.03,0,1)[...,None]*(np.abs(x/w-.5)<.45)[...,None]*(y/h<.7)[...,None]); fair=np.clip((s.max(-1)-.30)/.15,0,1)[...,None]*np.clip((s[...,0]-s[...,2])*6,0,1)[...,None]; l=soft(c,1,5,20,3); k=k*fair; c=s*k+l*(1-k)
                X=np.abs(x/w-.5); Y=y/h
                if hair:
                    clip=((c.max(-1)-c.min(-1)<.09)&(c.max(-1)>.36)&(Y>.8)&(x/w>.33)).astype(np.uint8); clip=cv2.dilate(clip,np.ones((9,9),np.uint8))>0; c[clip]=(.16,.10,.07)   # paint over hair clips and labels
                    q=1-np.clip((c@LUM-.17)/.14,0,1); q*=~((Y>.33)&(Y<.375)&(X<.045)); q*=~((x/w<.225)&(Y>.6)|(x/w<.33)&(Y>.85)); q*=1-np.clip(1.6-(X/.2)**4-((Y-.6)/.17)**4,0,1); q=cv2.GaussianBlur(q.astype(np.float32),(5,5),0); c=dye(c,hair,q)
                    if skin: c=c*(1-(1-q[...,None])*(1-np.array(skin,np.float32)))
                elif skin: c=c*(1-fair*(1-np.array(skin,np.float32))) 
                c=eye_picture(lash_line(c),eye_color)
            elif 'lash' in m.name: pass
            else:
                c=soft(c,1,5,20,3)
                if hair: c=dye(c,hair,np.ones((h,w),np.float32),(a[...,3]>.5).astype(np.float32))
            a[...,:3]=c; i.pixels[:]=a[::-1].ravel(); i.update(); i.pack()
        if 'opacity' not in m.name:
            b.inputs['Roughness'].default_value=.58; b.inputs['Specular IOR Level'].default_value=.28
            for l in list(b.inputs['Normal'].links):
                l.from_node.inputs[0].default_value=.25
