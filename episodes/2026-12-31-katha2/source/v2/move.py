import sys, time; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts')
import film
d='/Users/kavanbrahmbhatt/.claude/jobs/bfc93866/tmp/art/g2/'; C=' The characters, their design and the place stay exactly the same.'
S=[('lamp','p_lamp',"The little brown mouse walks slowly forward towards the giant dark figure, carefully holding up his small lamp; the flame flickers and its warm light moves over the stone floor. The giant figure stays a still black shape. Very slow camera push in.",3.0),
('eye','q_eye',"The closed eye opens slowly and wide, and the iris shines bright glowing gold, throwing golden light over the dark skin. Nothing else moves. Locked camera.",2.7),
('ride','p_ride2',"The gigantic mouse walks proudly towards us with heavy steps, carrying the elephant-headed god on his back; the god is calm and smiling, his ears sway, marigold petals fall, lamps flicker. The camera slowly moves back.",4.4),
('glow','p_glow2',"Hundreds of lamps flare up bright, a golden beam of light pours down, petals swirl and fall around the seated elephant-headed god; his ears move gently, he looks lovingly at us. Very slow push in.",3.4),
('out','p_face',"A sudden wind blows from the side, his whiskers and fur flutter, the flame of the lamp bends and goes out, leaving only smoke; everything becomes dark and the mouse looks frightened. Locked camera.",2.7),
('face','p_face',"The little mouse looks up full of hope and blinks, his whiskers tremble, he lifts the lamp a little higher; the flame flickers warmly on his face. Locked camera.",2.7),
('palm','p_palm',"Golden light grows brighter and brighter out of the still open palm, tiny golden sparks fly towards us. The hand does not move. Locked camera.",2.0)]
for n,p,a,t in S:
    s=time.time()
    try: c=film.act(d+p+'.png',a+C,t); open(d+n+'.path','w').write(str(c)); print(n,round(time.time()-s),c.name,flush=True)
    except Exception as e: print(n,'FAILED',str(e)[:300],flush=True)
