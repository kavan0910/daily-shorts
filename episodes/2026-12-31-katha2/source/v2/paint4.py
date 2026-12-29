import sys; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts')
import film
A='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/'; d=A+'g2/'; M='/Users/kavanbrahmbhatt/code/daily-shorts/cast/ganesha.png'; R=A+'gv/c_mouse.png'; K=A+'gv/1dark.png'
ST=' Hand-drawn 2D animated film, crisp dark ink outlines, cel shading, night blue and lamp gold, sharp fine detail. No text.'
J=dict(palm2=('Redraw this exact picture as a crisp, highly detailed close-up: a raised open palm in blessing with four long fingers side by side and one thumb, exactly like in the picture, gold bangles at the wrist. Same fingers, same pose. Warm golden light glows from the palm. Plain empty deep night blue background, no other hand, no axe.',[d+'c_palm.png']))
for n in sys.argv[1:] or J:
    try: film.repaint(d+'p_'+n+'.png', J[n][0]+ST, J[n][1]); print(n,flush=True)
    except Exception as e: print(n,'FAILED',e,flush=True)
