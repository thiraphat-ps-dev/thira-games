import sys
from PIL import Image
f=sys.argv[2:];c=2 if len(f)>1 else 1;w=960 if c==2 else 1280;h=w*9//16;o=Image.new('RGB',(w*c,h*-(-len(f)//c)))
for i,n in enumerate(f):
    a=Image.open(f'o/{n}.png').convert('RGB');a.thumbnail((w,h));o.paste(a,(i%c*w,i//c*h))
o.save(f'o/{sys.argv[1]}.jpg',quality=90)
