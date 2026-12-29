import sys; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts')
import film
A='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/'; d=A+'g2/'; M='/Users/kavanbrahmbhatt/code/daily-shorts/cast/ganesha.png'; R=A+'gv/c_mouse.png'; K=A+'gv/1dark.png'
ST=' Hand-drawn 2D animated film, crisp dark ink outlines, cel shading, night blue and lamp gold, sharp fine detail. No text.'
J=dict(
 lamp=('Seen from low behind him: this small brown mouse walks across the dark stone temple floor holding up one tiny burning clay lamp. In front of him towers the enormous dark seated figure from the second picture, only a black silhouette with a faint gold edge from the little lamp. Deep darkness all around, the lamp is the only light.',[R,K]),
 face=('Close-up of this same small brown mouse in the dark temple at night, looking up with big hopeful shining eyes, holding a small burning clay lamp in both paws in front of his chest. Warm lamp light on his face, black darkness behind.',[R]),
 eyes=('Extreme close-up of this exact elephant face: the forehead with the red tilak, both closed eyes and the top of the trunk fill the picture. Both eyes are gently closed. Almost everything is in deep night-blue shadow with thin golden light on the edges. Sharp wrinkles and ink lines.',[d+'c_eyes.png']),
 tusk=('Redraw this exact picture as a crisp, highly detailed close-up: the short broken tusk with its rough broken edge, the ridged trunk, the marigold garland and gold necklaces, sharp clean ink outlines. Same picture, same angle. Dark background, bright golden light from the left.',[d+'c_tusk.png']),
 modak=('Crisp detailed close-up of only this hand with gold bangles holding one white pleated modak sweet on the open palm, soft steam rising, sharp clean ink outlines, golden light, dark temple with many small burning lamps blurred behind.',[A+'gv/c_rope.png']),
 palm=('Crisp detailed close-up of the raised open palm of this same god, facing us in blessing, gold bangles at the wrist, warm golden light streaming out from the palm, tiny golden sparks, dark temple behind. Five fingers. Sharp clean ink outlines.',[d+'c_palm.png']),
 ride=('This same elephant-headed god, with the same face, crown, red clothes and four arms, rides on the back of this same brown mouse, who is now as big as a horse, strong and proud, wearing a gold harness with bells. They stride out of the tall temple gate towards us, seen from low, golden light and marigold petals bursting behind them.',[M,R]))
for n in sys.argv[1:] or J:
    try: film.repaint(d+'p_'+n+'.png', J[n][0]+ST, J[n][1]); print(n,flush=True)
    except Exception as e: print(n,'FAILED',e,flush=True)
