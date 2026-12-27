from PIL import Image
a=Image.open('sat/r1.jpg').resize((760,690));b=Image.open('sat/r2.jpg').resize((690,690));h=Image.open('sat/h2024-01-08.jpg');print(h.size,h.getextrema())
o=Image.new('RGB',(1450,690));o.paste(a,(0,0));o.paste(b,(760,0));o.save('o/sat.png')
