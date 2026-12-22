"""Run in the 993 Blender project. The browser composites the orbit passes."""
import bpy
scene=bpy.context.scene
for obj in scene.objects:
    if obj.name.startswith('Torus'):
        obj.hide_render=True
scene.cycles.samples=12
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath='/tmp/core.png'
bpy.ops.render.render(write_still=True)
