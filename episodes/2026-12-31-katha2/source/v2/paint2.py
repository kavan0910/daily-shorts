import sys; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts')
import film
A='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/'; d=A+'g2/'; M='/Users/kavanbrahmbhatt/code/daily-shorts/cast/ganesha.png'; R=A+'gv/c_mouse.png'; K=A+'gv/1dark.png'
ST=' Hand-drawn 2D animated film, crisp dark ink outlines, cel shading, night blue and lamp gold, sharp fine detail. No text.'
J=dict(
 eyes2=('Change only the tusk on the left side of the picture: it is broken off short, a small stump with a rough broken edge. Keep everything else exactly the same.',[d+'p_eyes.png']),
 tusk2=('Change only the colour of the skin: warm glowing orange-peach skin like the second picture, lit by golden lamps. Keep everything else exactly the same, keep the short broken tusk.',[d+'p_tusk.png',M]),
 modak2=('Replace the whole background with plain empty deep night blue and a few small soft out-of-focus golden lights. No face, no statue. Keep the hand, the bangles, the white modak and the steam exactly the same, with warm orange-peach skin.',[d+'p_modak.png']),
 axe2=('Replace the whole background with plain empty deep night blue and a few small soft out-of-focus golden lights. No faces, no statues. Keep the hand, the bangle and the golden axe exactly the same.',[d+'p_axe.png']),
 ride2=('A gigantic brown mouse, as tall as a temple door, walks towards us through the stone temple gate at night: big round pink ears, whiskers, pink nose, small paws, long thin pink tail, a gold chain and a red and gold saddle cloth. The elephant-headed god from the second picture sits on its back, smiling, with the same crown, face, orange garland and red clothes, one palm raised in blessing. Hundreds of golden lamps and marigold petals. Low camera.',[R,M]))
for n in sys.argv[1:] or J:
    try: film.repaint(d+'p_'+n+'.png', J[n][0]+ST, J[n][1]); print(n,flush=True)
    except Exception as e: print(n,'FAILED',e,flush=True)
