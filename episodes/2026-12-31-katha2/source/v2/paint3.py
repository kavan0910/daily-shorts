import sys; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts')
import film
A='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/'; d=A+'g2/'; M='/Users/kavanbrahmbhatt/code/daily-shorts/cast/ganesha.png'; R=A+'gv/c_mouse.png'; K=A+'gv/1dark.png'
ST=' Hand-drawn 2D animated film, crisp dark ink outlines, cel shading, night blue and lamp gold, sharp fine detail. No text.'
J=dict(glow2=('Redraw this exact picture crisper, with sharp clean dark ink outlines and fine engraved gold detail. Same god, same four arms, same axe, rope, blessing palm and modak, same mouse, same hundreds of golden lamps, light beams and falling petals. The tusk on the left stays broken short.',[A+'gv/9glow.png']))
for n in sys.argv[1:] or J:
    try: film.repaint(d+'p_'+n+'.png', J[n][0]+ST, J[n][1]); print(n,flush=True)
    except Exception as e: print(n,'FAILED',e,flush=True)
