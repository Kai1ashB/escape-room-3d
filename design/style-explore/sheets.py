import sys
from PIL import Image
for s in sys.argv[1].split(','):
    ims=[Image.open(f'shot-{s}-{v}.png') for v in ['title','game','pause']]
    w,h=ims[0].size
    sheet=Image.new('RGB',(w, h*3+20),'white')
    for i,im in enumerate(ims): sheet.paste(im,(0,i*(h+10)))
    sheet.save(f'sheet-{s}.png')
