from PIL import Image, ImageDraw, ImageFont
import os
S='shots/'; O='ann/'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default()
R=(194,54,28)
def ann(name,boxes,crop=None,scale=2):
    im=Image.open(S+name+'.jpg').convert('RGB')
    if crop: im=im.crop(crop)
    im=im.resize((im.width*scale//(2 if im.width>1100 else 1), im.height*scale//(2 if im.width>1100 else 1)),Image.LANCZOS)
    k=scale/(2 if Image.open(S+name+'.jpg').width>1100 else 1)
    d=ImageDraw.Draw(im)
    ox,oy=(crop[0],crop[1]) if crop else (0,0)
    for i,b in enumerate(boxes,1):
        x0,y0,x1,y1=[(v-(ox if j%2==0 else oy))*k for j,v in enumerate(b)]
        d.rounded_rectangle((x0-6,y0-6,x1+6,y1+6),radius=10,outline=R,width=6)
        cx,cy=x1+6,y0-6
        d.ellipse((cx-22,cy-22,cx+22,cy+22),fill=R)
        d.text((cx,cy),str(i),fill='white',font=F,anchor='mm')
    im.save(O+name+'.jpg',quality=88)
ann('home',[(40,250,590,430)])
ann('featured_blank',[(16,346,344,672)],crop=(0,0,1440,673))
ann('collection',[(262,290,430,471),(600,380,750,471)])
ann('collection2',[(262,40,420,70),(590,230,750,400)])
ann('product_strips',[(600,188,732,208),(600,215,760,232)])
ann('product_mccain',[(600,188,732,208),(600,160,690,182)])
ann('related_blank',[(135,455,1305,673)])
ann('cart_loading',[(760,15,860,52),(830,250,900,290)])
ann('checkout_error',[(170,155,502,200)])
ann('checkout_pay',[(161,362,511,396)])
ann('shipping_empty',[(90,130,240,160),(90,165,900,215)])
ann('privacy_empty',[(90,130,240,160),(300,280,340,320)])
ann('faq404',[(380,225,630,320)])
ann('contact',[(650,240,895,285),(650,322,815,340),(650,420,800,470)])
ann('instagram',[(390,78,560,93),(390,122,495,137),(440,380,570,405)])
ann('expired',[(380,180,630,245)])
ann('tiktok',[(195,60,400,110)])
