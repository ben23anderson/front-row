# Renders one outfit, or one model's head: a walk and a close-up, plus data pictures for each.
#   _m: white where a dress is; on ready-made clothes, red the top and green the bottom.
#   _p: on cloth, red/green/blue are stripes/dots/flowers; on the face, lips/eyeshadow/blush.
import sys,os; from outfits import *
C=dict
MODELS={
 'imani':C(face='Female_Party_02',skin=(.74,.62,.56),eye=(.36,.20,.10)),
 'mei':C(face='Female_Adult_03',eye=(.30,.17,.10)),
 'freya':C(face='Female_Party_01',eye=(.30,.55,.80)),
 'lucia':C(face='Female_Adult_08',hair=(.34,.17,.10),skin=(.95,.90,.86),eye=(.50,.32,.14)),
 'rowan':C(face='Female_Adult_15',hair=(.68,.27,.12),skin=(1.08,1.06,1.06),eye=(.30,.58,.36)),
 'elsie':C(face='Female_Adult_13',eye=(.40,.60,.72)),
 'clara':C(face='Female_Adult_17',bun=.055,eye=(.36,.56,.62)),
 'priya':C(face='Female_Adult_05',skin=(.82,.72,.64),eye=(.34,.18,.09)),
 'zuri':C(face='Business_Female_01',skin=(.66,.60,.60),eye=(.30,.16,.09)),
 'nia':C(face='Female_Adult_11',skin=(.62,.50,.45),eye=(.32,.17,.09)),
 'noor':C(face='Female_Adult_14',hair=(.42,.24,.15),eye=(.46,.42,.20)),
 'sloane':C(face='Female_Adult_04',eye=(.42,.52,.62)),
 'hana':C(face='Sports_Female_02',eye=(.28,.15,.09)),
 'june':C(face='Female_Adult_12',hair=(.93,.42,.62),eye=(.45,.34,.66))}
LENGTH={'slip':.98,'swing':.74,'gown':1.27}; ROUGH={'slip':.42,'swing':.52,'gown':.44}
what,which=sys.argv[1:3]; test=len(sys.argv)>3; w='f_walk_self-assured'; outfit=OUTFITS.get(which); kind=which if what=='body' and not outfit else 'slip'
def picture(name,a):
    h,wd=a.shape[:2]; i=bpy.data.images.new(name,wd,h,float_buffer=False); i.colorspace_settings.name='Non-Color'
    q=np.ones((h,wd,4),np.float32); q[...,:3]=a[::-1]; i.pixels[:]=q.ravel(); i.pack(); return i
def prints():
    W,H=2048,2048; y,x=np.mgrid[0:H,0:W]; L=LENGTH[kind]; round_m=1.0; out=np.zeros((H,W,3),np.float32)
    n=26; out[...,0]=((x/W*n)%1<.5)
    n=26; r=round(n*L/round_m/1.0); 
    gx=x/W*n; gy=y/H*r; gx=gx+.5*(np.floor(gy)%2); dx=(gx%1-.5); dy=(gy%1-.5)*1.0; out[...,1]=(dx*dx+dy*dy)<.30**2
    rng=np.random.default_rng(4); f=np.zeros((H,W),np.float32); cells=11; rows=max(3,round(cells*L))
    for c in range(cells):
        for q in range(rows):
            for s in range(3):
                cx=(c+[.3,.8,.15][s]+rng.uniform(-.1,.1))/cells*W; cy=(q+[.3,.62,.85][s]+rng.uniform(-.08,.08))/rows*H; R=[.23,.17,.09][s]/cells*W*rng.uniform(.85,1.15); turn=rng.uniform(0,6.28); sy=(W/round_m)/(H/L)
                bx=int(R*2.4)+2; ys=np.arange(max(0,int(cy-bx)),min(H,int(cy+bx))); xs=np.arange(int(cx-bx),int(cx+bx)); X,Y=np.meshgrid(xs-cx,(ys-cy)*sy); t=np.arctan2(Y,X)+turn; d=np.hypot(X,Y)
                petal=d<R*(.62+.38*np.abs(np.cos(t*2.5))); v=np.where(d<R*.24,.25,np.where(petal,1,0)).astype(np.float32)
                for a in (turn+.6,turn+3.4):   # two leaves
                    u=X*np.cos(a)+Y*np.sin(a)-R*1.45; k=-X*np.sin(a)+Y*np.cos(a); v=np.maximum(v,np.where((u/(R*.55))**2+(k/(R*.2))**2<1,.55,0))
                f[np.ix_(ys,xs%W)]=np.maximum(f[np.ix_(ys,xs%W)],v)
    out[...,2]=f; return picture('prints',out)
def face_layer(mesh):
    # Every face shares one layout, so lips, lids and cheeks are always in the same place on the skin picture.
    for m in mesh.data.materials:
        if 'head' not in m.name: continue
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and 'color' in n.image.name:
                i=n.image; wd,h=i.size; a=np.array(i.pixels[:]).reshape(h,wd,4); y,x=np.mgrid[0:h,0:wd]; x=x/wd; y=1-y/h
                blob=lambda cx,cy,rx,ry,p=2,s=1.25:np.clip(s-((abs((x-cx)/rx))**p+(abs((y-cy)/ry))**p),0,1)
                a[...,3]=1; red=np.clip((a[...,0]-a[...,1])*9-1.5,0,1); out=np.zeros((h,wd,3),np.float32); out[...,0]=blob(.5,.407,.047,.024)*np.clip(red+.35,0,1)
                for cx,s in ((.432,-1),(.568,1)):
                    out[...,1]=np.maximum(out[...,1],blob(cx+s*.004,.260,.045,.021)); out[...,2]=np.maximum(out[...,2],blob(cx+s*.032,.335,.052,.036,2,1.0))
                    a[...,:3]*=(1-blob(cx,.279,.034,.0085)*.45)[...,None]
                i.pixels[:]=a.astype(np.float32).ravel(); i.update(); return picture('face',out[::-1])
def flat(m,kind_,pic):
    # A copy of a material that shows one plain color and keeps its see-through parts.
    c=m.copy(); t=c.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
    e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*kind_,1) if not isinstance(kind_,str) else (0,0,0,1); q=t.nodes.new('ShaderNodeBsdfTransparent'); x=t.nodes.new('ShaderNodeMixShader')
    if pic: i=t.nodes.new('ShaderNodeTexImage'); i.image=pic; t.links.new(i.outputs[0],e.inputs[0])
    if pic and m.name.startswith('strap'): u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='print'; t.links.new(u.outputs[0],i.inputs[0])
    al=b.inputs['Alpha']
    if al.links: t.links.new(al.links[0].from_socket,x.inputs[0])
    else: x.inputs[0].default_value=al.default_value
    t.links.new(q.outputs[0],x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],out.inputs[0]); return c
def strap_uv(body):
    # Continue the print onto the straps and lining, using the same wrap as the dress.
    L=body.data.uv_layers.new(name='print'); W=body.matrix_world; hem=1.315-LENGTH[kind]
    for lp in body.data.loops:
        c=W@body.data.vertices[lp.vertex_index].co; L.data[lp.index].uv=((math.atan2(c.x,.045-c.y)/(2*math.pi))%1,(c.z-hem)/LENGTH[kind])

def slim(body):
    vg={g.index:g.name for g in body.vertex_groups}; body.data.update(); k=body.matrix_world.to_scale().x
    for v in body.data.vertices:
        t=sum(g.weight for g in v.groups if any(q in vg[g.group] for q in ('UpperArm','Forearm')))
        if t>.02: v.co-=v.normal*(min(1,t)*.0055/k)
def no_jewels(h):
    # Grey pieces below the chin are necklaces and collars.
    H=h.matrix_world; pic={}
    for m in h.data.materials:
        i=[n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and 'color' in n.image.name]
        if i and 'body' not in m.name: wd,hh=i[0].size; pic[m.name]=np.array(i[0].pixels[:]).reshape(hh,wd,4)
    def ok(c,m,uv):
        if m not in pic or (H@c).z>1.50: return True
        if 'head' in m and uv.x<.1 and uv.y>.955: return False
        a=pic[m]; y,x=int(uv.y*a.shape[0])%a.shape[0],int(uv.x*a.shape[1])%a.shape[1]; q=a[max(0,y-6):y+7,max(0,x-6):x+7,:3].reshape(-1,3).mean(0)
        return not(q.max()>.32 and q.max()-q.min()<.10)
    keep(h,ok)
def cast(M):
    """The shared body, plus one styled head."""
    arm,body=person('Sports_Female_01'); W=body.matrix_world; paint(body)
    keep(body,lambda c,m,uv:(W@c).z>.17 and ('head' not in m or 1.3<(W@c).z<1.5)); slim(body)
    a2,h=person(M['face']); H=h.matrix_world; split_lashes(h); no_jewels(h); paint(h,M['eye'],M.get('hair'),M.get('skin')); head=face_layer(h)
    g=tone(tex(M['face'],'head'),NECK)/tone(tex('Sports_Female_01','head'),NECK)
    keep(h,lambda c,m,uv:('body' not in m or (H@c).z>1.56) and not((H@c).z<1.45 and 'opacity' in m and abs((H@c).x)<.05)); fade=FADE.get(M['face'],(1.425,1.462)); reshape(h,bun=M.get('bun',0)); gain(h,(1,1,1),fade); attach(h,arm); bpy.data.objects.remove(a2)
    shrink(body,lambda c:c.z>1.44,.006); shrink(body,lambda c:1.40<c.z<=1.44,.003); gain(body,np.ones(3))
    a3,s=person('Female_Party_02'); S=s.matrix_world; paint_shoes=s; keep(s,lambda c,m,uv:'body' in m and (S@c).z<.27)
    gain(s,tone(tex('Sports_Female_01','body'),SHIN)/tone(tex('Female_Party_02','body'),SHIN),(.262,.20)); attach(s,arm); shrink(body,lambda c:c.z<.27,.002); bpy.data.objects.remove(a3)
    return arm,body,h,s,head,g
def dressed(O):
    """A body in ready-made clothes, with no head, joined to the shared walk."""
    arm,body=person(O['face']); W=body.matrix_world; mark=repaint(body,O)
    i=img(tex(O['face'],'head')); wd,hh=i.size; pic=np.array(i.pixels[:]).reshape(hh,wd,4)
    neck=lambda uv:.35<pic[int(uv.y*hh)%hh,int(uv.x*wd)%wd,0] and .15<uv.x<.85   # leave out long hair
    stray=lambda c,m:c.z>1.505 or 'head' in m and c.z>1.45 and (abs(c.x)>.06 or c.z>1.47 and abs(c.x)>.04)   # earrings and curls
    keep(body,lambda c,m,uv:'opacity' not in m and ('head' not in m or 1.25<(W@c).z<1.5 and neck(uv)) and not stray(W@c,m)); trim(body)
    g=tone(tex('Sports_Female_01','head'),NECK)/tone(tex(O['face'],'head'),NECK)
    for m in body.data.materials:   # only the neck and chest are left of the head's own skin
        if 'head' in m.name:
            for n in m.node_tree.nodes:
                if n.type=='TEX_IMAGE' and 'color' in n.image.name: i=n.image; q=np.array(i.pixels[:],np.float32).reshape(-1,4); q[:,:3]*=g; i.pixels[:]=q.ravel(); i.update(); i.pack()
    shrink(body,lambda c:c.z>1.44,.006)
    a2,h=person('Sports_Female_02'); H=h.matrix_world; keep(h,lambda c,m,uv:'body' not in m and (H@c).z>1.45); reshape(h); attach(h,arm); bpy.data.objects.remove(a2)
    return arm,body,h,mark
s=reset()
if outfit:
    arm,body,h,mark=dressed(outfit); body.modifiers['sub'].render_levels=1; pr=prints(); mark=picture('mark',mark); fl=None; g=[1,1,1]; mat=strap=None; src,N=pose(arm,w)
else:
    M=MODELS[which] if what=='head' else MODELS['hana']; arm,body,h,shoes,fl,g=cast(M)
    grey=(.78,.78,.78); mat=cloth_material('silk',grey,ROUGH[kind]); strap=cloth_material('strap',grey,ROUGH[kind]); d=dress(arm,body,kind,mat); halter(body,strap); strap_uv(body); pr=prints(); smile(arm,1.2); src,N=pose(arm,w)
    if what=='body': shapes=loop(simulate(arm,body,d,30,1,2*N),N,N+1,8)
    else: d.modifiers.remove(d.modifiers['cloth'])
studio()
for o in bpy.data.objects:
    if o.type=='LIGHT' and o.location.y>0: o.data.energy*=.45
s.world.node_tree.nodes['Background'].inputs[1].default_value=.55; print(what,which,'frames',N,flush=True)
out=os.path.join(os.environ['RENDERS'],'%s_%s'%(what,which)); os.makedirs(out,exist_ok=True); open(out+'/skin.txt','w').write(' '.join('%.4f'%v for v in g)); slots=[]
if what=='body':
    h.visible_camera=False; seen=[body] if outfit else [body,shoes,d]
else:
    for o in (body,shoes,d): o.is_holdout=True
    seen=[h]
for o in seen:
    for i,m in enumerate(o.data.materials):
        if outfit:
            on='body' in m.name; p=flat(m,(0,0,0),pr if on else None)
            if on: t=p.node_tree; u=t.nodes.new('ShaderNodeUVMap'); k=t.nodes.new('ShaderNodeVectorMath'); k.operation='SCALE'; k.inputs['Scale'].default_value=1.25; pic=next(n for n in t.nodes if n.type=='TEX_IMAGE' and n.image==pr); t.links.new(u.outputs[0],k.inputs[0]); t.links.new(k.outputs[0],pic.inputs[0])
            slots.append((o,i,m,flat(m,(0,0,0),mark if on else None),p)); continue
        cloth=m in (mat,strap); slots.append((o,i,m,flat(m,(1,1,1) if cloth else (0,0,0),None),flat(m,(0,0,0),pr if cloth else fl if 'head' in m.name else None)))
def use(n):
    for q in slots: q[0].data.materials[q[1]]=q[2+n]
def shot(name,samples):
    v=s.view_settings
    for n,ext in ((0,''),(1,'_m'),(2,'_p')):
        if n==1 and what=='head': continue
        use(n); v.view_transform='Raw' if n else 'Standard'; v.exposure=0 if n else -.5; s.cycles.samples=12 if n else samples; s.cycles.use_denoising=not n
        s.render.filepath=os.path.abspath(out+'/'+name+ext+'.png'); bpy.ops.render.render(write_still=True)
    use(0)
if what=='head': s.render.use_border=True; s.render.use_crop_to_border=False; s.render.border_min_x=.2; s.render.border_max_x=.8; s.render.border_min_y=.64; s.render.border_max_y=1
for i in ([4] if test else range(18)):
    k=i*N//18; s.frame_set(N+1+k)
    if what=='body' and not outfit: wear(d,shapes[k])
    p=arm.matrix_world@arm.pose.bones['Bip01 Pelvis'].head; camera((0,p.y,.875),1.95,440,880); shot('w%02d'%i,18)
s.render.use_border=False; q=arm.matrix_world@arm.pose.bones['Bip01 Head'].head; camera((q.x,q.y,q.z-.08),.74,720,900,3); shot('close',36); print('done',flush=True)
