# Ready-made clothes from the library, repainted in plain grey so the game can dye them.
from style import *
#        face: whose clothes. flat: how much to blur a printed fabric. bare: arms are skin. one: a dress, so there is no second color.
OUTFITS={
 'moto':dict(face='Female_Adult_04'),'belted':dict(face='Female_Adult_07'),'hoodie':dict(face='Female_Adult_12'),
 'tunic':dict(face='Female_Adult_03',bare=1),'mini':dict(face='Female_Party_02',flat=14,bare=1),'shorts':dict(face='Female_Party_01',bare=1),
 'suit':dict(face='Business_Female_04',flat=5),'knit':dict(face='Female_Adult_14'),'sheath':dict(face='Female_Adult_11',one=1)}
def zones(c,O):
    """Where the top, the bottom, the skin and the shoes are. Every body picture in the library is laid out the same way."""
    h,w=c.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); X=np.abs(X/w-.5); Y=Y/h; r,g,b=c[...,0],c[...,1],c[...,2]
    skin=(r>.5)&(r-b>.13)&(r-g>.05); hands=(Y<.275)&(X>.30); feet=(Y<.29)&(X>.165)&~hands
    if O.get('one'): top=((X<.17)|((Y>.41)&(Y<.605)))&~skin; low=np.zeros_like(top); skin|=hands; return top,low,skin
    side=(Y>.49)&(X>.185); f=O['face']
    if f in ('Female_Adult_04','Female_Adult_07','Female_Adult_03','Business_Female_04','Female_Adult_14'): skin&=~side   # long pants
    middle=((X<.185)|((X<.22)&(Y>.76))|((X<.22)&(Y>.5)&(Y<.74)&(c.max(-1)>.02)&(X<.20)))
    arms=(Y>.27)&(Y<.5)&(X>=.185); top=(middle|(arms&(not O.get('bare'))))&~skin&~side; low=side&~skin
    if O['face']=='Female_Party_02': low|=(X<.22)&(Y>.80); top&=~low; low&=(Y<.655)|(X<.22)
    if O['face']=='Female_Adult_04': low&=Y<.885
    if O['face']=='Female_Adult_07': low&=Y<.873
    if O['face']=='Female_Party_01': low&=Y<.675
    if O['face']=='Female_Adult_12': low&=(Y<.775)|(X>.44)
    if O['face']=='Business_Female_04': low&=Y>.575
    if f=='Female_Adult_03': top=(r-g>.05)&(b-g>.07)&~hands&~(feet&(X>.235))&~(arms&(X<.42)); low=side&~top; skin&=~top
    if f=='Female_Adult_14': low=side&(b>r+.01)&(X>.2); top|=(X<.3)&(Y>.27)&~low&~skin; top&=~feet; top|=feet&(X<.25)&(r>b+.02)&(r>.3); top&=~((X<.12)&(Y>.38)&(Y<.56)&(r<.28))
    if O.get('bare'): skin|=arms&~top
    return top,low,skin|hands
def repaint(mesh,O):
    """Grey clothes, matched skin, quieter shoes. Returns a picture of which part is which: red the top, green the bottom."""
    face=O['face']; sports=tone(tex('Sports_Female_01','body'),HAND); mine=tone(tex(face,'body'),HAND)
    for m in mesh.data.materials:
        if 'body' not in m.name: continue
        for n in m.node_tree.nodes:
            if n.type!='TEX_IMAGE' or 'color' not in n.image.name: continue
            i=n.image; i.scale(2048,2048); w,h=i.size; a=np.array(i.pixels[:],np.float32).reshape(h,w,4)[::-1].copy(); c=a[...,:3]; top,low,skin=zones(c,O)
            if O.get('bare'):   # no tattoos, so everyone can wear it
                for x0,x1,y0,y1 in {'Female_Adult_03':[(.24,.35,.34,.49)],'Female_Party_02':[(.25,.316,.28,.36)]}.get(face,[]):
                    p=c[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]; ink=(p@LUM<.88*cv2.GaussianBlur(p@LUM,(0,0),40)).astype(np.uint8); p[:]=cv2.inpaint((np.clip(p,0,1)*255).astype(np.uint8),cv2.dilate(ink,np.ones((9,9),np.uint8)),7,cv2.INPAINT_TELEA).astype(np.float32)/255
            s=soft(c,2,9,34,9); l=c@LUM; out=s.copy(); seen=(c.max(-1)>.004)
            for z in (top,low):
                if not z.any(): continue
                k=(z&(c.max(-1)>.05)).astype(np.float32); q=cv2.GaussianBlur(l*k,(0,0),O['flat'])/np.maximum(cv2.GaussianBlur(k,(0,0),O['flat']),.02) if O.get('flat') and z is top else cv2.bilateralFilter(l,7,.08,3); ref=np.median(q[z&seen]); v=.60*np.clip((q+.03)/(ref+.03),.5,1.5)**.55; out[z]=np.clip(v,0,.88)[z][:,None]
            out[skin]=(s*(sports/mine))[skin]; rest=~(top|low|skin); g=(s@LUM)[...,None]; out[rest]=(g*.75+s*.25)[rest]
            a[...,:3]=out; i.pixels[:]=a[::-1].ravel(); i.update(); i.pack(); e=np.zeros((h,w,3),np.float32); e[...,0]=top; e[...,1]=low
            b=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.6
            return e
HAND=(.03,.15,.06,.17)
def trim(body):
    """Bring the clothes in a little, leaving hands, feet and head alone."""
    vg={g.index:g.name for g in body.vertex_groups}; body.data.update(); W=body.matrix_world; I=W.inverted(); k=W.to_scale().x
    for v in body.data.vertices:
        share=lambda names:min(1,sum(g.weight for g in v.groups if any(q in vg[g.group] for q in names)))
        c=W@v.co; low=1-step(1.33,1.40,c.z); limb=share(('Arm','Forearm','Thigh','Calf')); trunk=share(('Spine','Pelvis','Clavicle'))
        c-=Vector((c.x,c.y-.045,0)).normalized()*(.009*trunk*low)   # straight in toward the spine, so linings stay inside
        v.co=I@c; v.co-=v.normal*(limb*.006*low/k)
