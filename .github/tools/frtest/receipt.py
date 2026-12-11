from PIL import Image, ImageDraw, ImageFont
W,H=700,1000;im=Image.new('RGB',(W,H),(250,248,240));d=ImageDraw.Draw(im)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',22);fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',26)
except Exception: f=fb=ImageFont.load_default()
y=30
for t,fn in [('BESTCASH & CARRY LUTON',fb),('VAT No 123 4567 89',f),('11/12/2026  14:32',f),('-'*40,f)]:
    d.text((30,y),t,font=fn,fill=(20,20,20));y+=34
lines=[('2 x HP10 FOIL BOX 220',2,'33.49'),('1 x NAPKIN 1PLY 5000',1,'27.99'),('4 x COKE CAN 24X330',4,'13.79'),('1 x KTC VEG OIL 20L',1,'37.49'),('2 x SAUCE POT 2OZ HING',2,'26.50'),('1 x BLUE ROLL 6PK',1,'10.99'),('3 x PIZZA BOX 12" PRINT',3,'21.99')]
for n,q,p in lines:
    d.text((30,y),n,font=f,fill=(20,20,20));tot='%.2f'%(q*float(p));d.text((520,y),tot,font=f,fill=(20,20,20));y+=34
    d.text((60,y),'@ %s each'%p,font=f,fill=(90,90,90));y+=34
d.text((30,y),'-'*40,font=f,fill=(20,20,20));y+=34
d.text((30,y),'SUBTOTAL',font=fb,fill=(20,20,20));y+=34;d.text((30,y),'VAT 20%',font=f,fill=(20,20,20))
im=im.rotate(2,expand=True,fillcolor=(200,200,200));im.save('receipt.jpg',quality=85)
