import bpy, addon_utils
print('EN', addon_utils.enable('bl_ext.user_default.mpfb', default_set=True))
from bl_ext.user_default.mpfb.services.locationservice import LocationService as L
print('DATA', L.get_user_data())
