# Every garment cut from the library: whose it is, and where it sits on her clothes picture.
# X is the distance from the middle of the picture, Y the distance from the top, both 0 to 1. All the pictures share one layout.
from style import *
def cut(c,rule):
    h,w=c.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); U=X/w; X=np.abs(U-.5); Y=Y/h; r,g,b=c[...,0],c[...,1],c[...,2]; l=c@LUM
    e=dict(X=X,Y=Y,U=U,r=r,g=g,b=b,l=l,skin=(r>.5)&(r-b>.13)&(r-g>.05),hands=(Y<.275)&(X>.30),arms=(Y>.27)&(Y<.502)&(X>=.17),feet=(Y<.30)&(X>.165)&(X<.36))
    return eval(rule,{'np':np},e)
P=dict
#   rule: which part of the picture. arms: how much arm the garment covers. flat: how much to blur a printed fabric. plain: parts that keep their own color.
#   loose: how far to bring it in, in millimetres.
GARMENTS={
 'Female_Adult_17':[P(name='tee',rule='((X<.17)&(Y<.86)|arms&(X<.225))&~skin'),
                    P(name='jeans',rule='(X>.165)&(Y>.545)',kind='bottom'),
                    P(name='flats',rule='feet',kind='shoes',fade=1)],
 'Sports_Female_02':[P(name='tank',rule='(X<.166)&(Y<.815)&~skin&((l>.24)|(Y<.5))'),P(name='joggers',rule='(X>.18)&(Y>.515)',kind='bottom')],
 'Female_Party_01':[P(name='cami',rule='(X<.18)&(Y<.83)&~skin'),P(name='shorts',rule='(X>.165)&(Y>.53)&(Y<.675)&~skin',kind='bottom')],
 'Female_Adult_01':[P(name='shirt',rule='((X<.18)|(X<.31)&(Y>.24)&(Y<.55)|(X>.44)&(Y>.24)&(Y<.55))&(g-b<.03)&(r-g>.04)')],
 'Female_Adult_15':[P(name='blouse',rule='~hands&~feet&(b>r+.015)',arms='long'),P(name='pencil',rule='(X>.185)&(Y>.49)&(Y<.722)&~skin&(b<r+.03)',kind='bottom')],
 'Female_Adult_02':[P(name='sweater',rule='((X<.185)&(Y<.862)|arms)&~skin',arms='long',plain='(b>r+.012)&(l>.45)')],
 'Female_Adult_03':[P(name='tunic',rule='(r-g>.05)&(b-g>.07)&~hands&(X<.235)&~arms&(Y<.805)'),P(name='leggings',rule='(X>.18)&(Y>.57)&~((r-g>.05)&(b-g>.07))',kind='bottom')],
 'Female_Party_02':[P(name='top',rule='(X<.19)&(Y<.80)&~skin',flat=14),P(name='mini',rule='((X>.18)&(Y>.5)&(Y<.66)|(X<.22)&(Y>.80))&~skin',kind='bottom'),P(name='heels',rule='feet',kind='shoes',fade=1)],
 'Female_Adult_04':[P(name='biker',rule='((X<.178)&(Y>.07)&(Y<.745)|arms|(X<.24)&(Y>.81))&~skin',arms='long',layer=1),P(name='cargo',rule='(X>.182)&(Y>.56)&(Y<.897)',kind='bottom')],
 'Female_Adult_05':[P(name='blazer',rule='((X<.205)&(Y<.765)|arms|(X<.21)&(Y<.27))&~(b>r+.02)',arms='long',layer=1,flat=9)],
 'Business_Female_04':[P(name='suit',rule='((X<.196)&(Y<.815)|arms&(Y<.48)|(X<.175)&(Y<.28))&~skin&(l<.42)',arms='long',layer=1,flat=5),P(name='trousers',rule='(X>.185)&(Y>.575)',kind='bottom',flat=5)],
 'Female_Adult_07':[P(name='field',rule='((X<.2)&(Y<.82)|arms)&~skin&~((r-g>.25)&(b-g>.04))',arms='long',layer=1),P(name='skinny',rule='(X>.19)&(Y>.535)&(Y<.876)',kind='bottom')],
 'Female_Adult_12':[P(name='hoodie',rule='((X<.186)&(Y<.85)|arms|(X<.24)&(Y>.80))&~skin',arms='long',layer=1,flat=6),P(name='bermudas',rule='((X>.18)&(Y>.49)&(Y<.77)|(X>.44)&(Y>.74))&~skin',kind='bottom'),P(name='sneakers',rule='feet',kind='shoes',fade=1,plain='l>.62')],
 'Female_Adult_14':[P(name='wrap',rule='((X<.31)|arms)&~hands&(r>b+.012)&(l>.2)&~skin',arms='long',layer=1),P(name='ankle',rule='feet&~skin&(X>.19)&(l<.36)',kind='shoes')],
 'Female_Adult_09':[P(name='long',rule='((X<.2)&(Y<.915)|arms)&~skin&(l<.46)&(r>b-.01)&~((Y>.432)&(Y<.665)&(X<.054*np.clip((.675-Y)/.12,0,1)**.7))&~((Y>.68)&(X<(Y-.68)*.19))',arms='long',layer=1)],
 'Female_Adult_11':[P(name='sheath',rule='((X<.172)|(Y>.405)&(Y<.605))&~skin',arms='long',kind='dress'),P(name='wide',rule='(X>.17)&(Y>.255)&(Y<.405)&~hands',kind='belt',plain='(r-b>.18)&(l>.3)'),P(name='tall',rule='feet&(Y<.285)|(X>.2)&(Y>.852)&~skin',kind='shoes')],
 'Business_Female_03':[P(name='pumps',rule='feet',kind='shoes',fade=1)]}
