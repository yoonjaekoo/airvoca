# frozen_string_literal: true

# Shinbong Xi 1st Complex (33평형, 3600mm x 2800mm) L-Shaped Kitchen
# Aesthetic: Warm Japandi / Modern Wood + Muted Sage
# Ready to run in SketchUp Ruby Console:
#   load 'c:/Users/yoonjaekoo/Desktop/직박구리/AirVoca/shinbong_xi_kitchen.rb'

require 'sketchup.rb'

module ShinbongXiKitchen
  # Convert millimeters to SketchUp internal units (inches)
  def self.mm(val)
    val.to_f.mm
  end

  def self.pt(x, y, z)
    Geom::Point3d.new(mm(x), mm(y), mm(z))
  end

  def self.create_material(materials, name, rgb, alpha = 1.0)
    mat = materials[name] || materials.add(name)
    mat.color = Sketchup::Color.new(*rgb)
    mat.alpha = alpha
    mat
  end

  def self.add_box(entities, x, y, z, w, d, h, material = nil, name = nil)
    return nil if w <= 0 || d <= 0 || h <= 0

    grp = entities.add_group
    grp.name = name if name
    pts = [
      pt(x,     y,     z),
      pt(x + w, y,     z),
      pt(x + w, y + d, z),
      pt(x,     y + d, z)
    ]
    face = grp.entities.add_face(pts)
    face.reverse! if face.normal.z < 0
    face.pushpull(mm(h))
    apply_material(grp, material) if material
    grp
  end

  def self.add_cylinder(entities, cx, cy, z, radius, height, material = nil, name = nil, segments = 24)
    grp = entities.add_group
    grp.name = name if name
    center = pt(cx, cy, z)
    normal = Geom::Vector3d.new(0, 0, 1)
    edges = grp.entities.add_circle(center, normal, mm(radius), segments)
    face = grp.entities.add_face(edges)
    face.reverse! if face.normal.z < 0
    face.pushpull(mm(height))
    apply_material(grp, material) if material
    grp
  end

  def self.apply_material(group, material)
    group.material = material
    group.entities.grep(Sketchup::Face).each do |f|
      f.material = material
      f.back_material = material
    end
  end

  def self.build
    model = Sketchup.active_model
    model.start_operation('Build Shinbong Xi Kitchen', true)

    mats = model.materials
    mat_floor      = create_material(mats, 'Japandi_Warm_Oak_Floor',     [196, 168, 130])
    mat_wall       = create_material(mats, 'Japandi_Warm_White_Wall',    [242, 239, 232])
    mat_tile       = create_material(mats, 'Subway_Tile_Ivory',          [235, 232, 224])
    mat_sage       = create_material(mats, 'Muted_Sage_Cabinet',         [142, 158, 144])
    mat_wood_light = create_material(mats, 'Japandi_Natural_Oak',        [205, 174, 132])
    mat_wood_dark  = create_material(mats, 'Japandi_Warm_Walnut',        [146, 112,  82])
    mat_granite    = create_material(mats, 'Dark_Granite_Countertop',    [ 46,  48,  50])
    mat_steel      = create_material(mats, 'Brushed_Stainless_Steel',    [192, 196, 200])
    mat_steel_dark = create_material(mats, 'Dark_Brushed_Steel',         [ 72,  75,  78])
    mat_black      = create_material(mats, 'Matte_Black_Metal',          [ 28,  29,  31])
    mat_glass      = create_material(mats, 'Clear_Window_Glass',         [195, 220, 230], 0.35)
    mat_ceramic    = create_material(mats, 'Matte_Ceramic_Cream',        [228, 220, 208])
    mat_terracotta = create_material(mats, 'Muted_Terracotta',           [184, 122,  98])
    mat_plant      = create_material(mats, 'Muted_Olive_Leaf',           [104, 126,  92])

    root = model.active_entities.add_group
    root.name = 'Shinbong_Xi_1st_Kitchen_33py'
    ents = root.entities

    # Room Dimensions (mm)
    room_w  = 3600
    room_d  = 2800
    wall_h  = 2400
    wall_t  = 120
    floor_t = 120

    # 1. Floor Slab (Warm Wood)
    add_box(ents, -wall_t, 0, -floor_t, room_w + wall_t * 2, room_d + wall_t, floor_t, mat_floor, 'Floor_Slab')

    # Subtle floor plank seam lines
    plank_grp = ents.add_group
    plank_grp.name = 'Floor_Plank_Seams'
    (1..17).each do |i|
      y_pos = i * 160
      next if y_pos >= room_d
      plank_grp.entities.add_line(pt(0, y_pos, 0.5), pt(room_w, y_pos, 0.5))
    end

    # 2. L-Shaped Walls (Back wall + Left wall with window opening)
    # Back wall
    add_box(ents, -wall_t, room_d, 0, room_w + wall_t * 2, wall_t, wall_h, mat_wall, 'Back_Wall')

    # Left wall with window cutout (Window: Y=950..2050, Z=1050..2100)
    win_y1 = 950
    win_y2 = 2050
    win_z1 = 1050
    win_z2 = 2100
    add_box(ents, -wall_t, 0,      0,      wall_t, win_y1,          wall_h,          mat_wall, 'Left_Wall_Front')
    add_box(ents, -wall_t, win_y2, 0,      wall_t, room_d - win_y2, wall_h,          mat_wall, 'Left_Wall_Rear')
    add_box(ents, -wall_t, win_y1, 0,      wall_t, win_y2 - win_y1, win_z1,          mat_wall, 'Left_Wall_Sill')
    add_box(ents, -wall_t, win_y1, win_z2, wall_t, win_y2 - win_y1, wall_h - win_z2, mat_wall, 'Left_Wall_Header')

    # 3. Window Frame & Glass on Left Wall
    win_grp = ents.add_group
    win_grp.name = 'Left_Window_Assembly'
    ft = 50
    add_box(win_grp.entities, -90, win_y1,          win_z1,          70, win_y2 - win_y1, ft, mat_wood_light, 'Win_Frame_Bottom')
    add_box(win_grp.entities, -90, win_y1,          win_z2 - ft,     70, win_y2 - win_y1, ft, mat_wood_light, 'Win_Frame_Top')
    add_box(win_grp.entities, -90, win_y1,          win_z1 + ft,     70, ft,              win_z2 - win_z1 - ft * 2, mat_wood_light, 'Win_Frame_Front')
    add_box(win_grp.entities, -90, win_y2 - ft,     win_z1 + ft,     70, ft,              win_z2 - win_z1 - ft * 2, mat_wood_light, 'Win_Frame_Rear')
    add_box(win_grp.entities, -90, (win_y1 + win_y2) / 2 - 20, win_z1 + ft, 70, 40, win_z2 - win_z1 - ft * 2, mat_wood_light, 'Win_Mullion')
    add_box(win_grp.entities, -60, win_y1 + ft,     win_z1 + ft,     12, win_y2 - win_y1 - ft * 2, win_z2 - win_z1 - ft * 2, mat_glass, 'Win_Glass')

    # 4. Subway Tile Backsplash (Back wall Z=890..1500, Left wall around window)
    bs_grp = ents.add_group
    bs_grp.name = 'Subway_Tile_Backsplash'
    bs_t = 12
    add_box(bs_grp.entities, 0, room_d - bs_t, 890, 2700, bs_t, 610, mat_tile, 'Backsplash_Back')
    add_box(bs_grp.entities, 0, 800,           890, bs_t, win_y1 - 800, 610, mat_tile, 'Backsplash_Left_Front')
    add_box(bs_grp.entities, 0, win_y2,        890, bs_t, room_d - win_y2, 610, mat_tile, 'Backsplash_Left_Rear')
    add_box(bs_grp.entities, 0, win_y1,        890, bs_t, win_y2 - win_y1, win_z1 - 890, mat_tile, 'Backsplash_Left_UnderWin')

    # Subtle subway tile grid lines (back wall)
    (0..7).each do |row|
      z = 890 + row * 75
      bs_grp.entities.add_line(pt(0, room_d - bs_t - 0.5, z), pt(2700, room_d - bs_t - 0.5, z))
    end

    # 5. L-Shaped Lower Cabinets (Muted Sage + plinth + vertical door seams + slim handles)
    low_grp = ents.add_group
    low_grp.name = 'Lower_Cabinets'
    cab_d = 600
    plinth_h = 100
    body_h = 750

    # Back run plinth & carcass (X=0..2700, Y=2200..2800)
    add_box(low_grp.entities, 0, room_d - cab_d + 60, 0,        2700, cab_d - 60, plinth_h, mat_black, 'Lower_Plinth_Back')
    add_box(low_grp.entities, 0, room_d - cab_d,      plinth_h, 2700, cab_d,      body_h,   mat_sage,  'Lower_Body_Back')

    # Left run plinth & carcass (X=0..600, Y=800..2200)
    add_box(low_grp.entities, 0, 800, 0,        cab_d - 60, 1400, plinth_h, mat_black, 'Lower_Plinth_Left')
    add_box(low_grp.entities, 0, 800, plinth_h, cab_d,      1400, body_h,   mat_sage,  'Lower_Body_Left')

    # Vertical door seam panels & slim handles — Back run (X=600..2700)
    back_door_w = 525
    4.times do |i|
      dx = 600 + i * back_door_w
      add_box(low_grp.entities, dx + 4, room_d - cab_d - 18, plinth_h + 6, back_door_w - 8, 18, body_h - 12, mat_sage, "Lower_Door_Back_#{i + 1}")
      # Slim horizontal bar handle near top
      add_box(low_grp.entities, dx + back_door_w / 2 - 55, room_d - cab_d - 34, plinth_h + body_h - 70, 110, 16, 12, mat_black, "Lower_Handle_Back_#{i + 1}")
    end

    # Vertical door seam panels & slim handles — Left run (Y=800..2200)
    left_door_w = 466
    3.times do |i|
      dy = 800 + i * left_door_w
      add_box(low_grp.entities, cab_d, dy + 4, plinth_h + 6, 18, left_door_w - 8, body_h - 12, mat_sage, "Lower_Door_Left_#{i + 1}")
      add_box(low_grp.entities, cab_d + 18, dy + left_door_w / 2 - 55, plinth_h + body_h - 70, 16, 110, 12, mat_black, "Lower_Handle_Left_#{i + 1}")
    end

    # 6. Dark Granite Countertop (Z=850..890) with Recessed Sink Cutout
    ct_grp = ents.add_group
    ct_grp.name = 'Dark_Granite_Countertop'
    ct_z = plinth_h + body_h
    ct_h = 40
    # Back run slab (X=0..2700, Y=2180..2800)
    add_box(ct_grp.entities, 0, room_d - 620, ct_z, 2700, 620, ct_h, mat_granite, 'Countertop_Back')
    # Left run slab split around sink cutout (Sink: X=110..510, Y=1200..1800)
    add_box(ct_grp.entities, 0,   800,  ct_z, 620, 400,  ct_h, mat_granite, 'Countertop_Left_Front')
    add_box(ct_grp.entities, 0,   1800, ct_z, 620, 380,  ct_h, mat_granite, 'Countertop_Left_Rear')
    add_box(ct_grp.entities, 0,   1200, ct_z, 110, 600,  ct_h, mat_granite, 'Countertop_Left_SinkBack')
    add_box(ct_grp.entities, 510, 1200, ct_z, 110, 600,  ct_h, mat_granite, 'Countertop_Left_SinkFront')

    # 7. Recessed Stainless Sink + Gooseneck Faucet
    sink_grp = ents.add_group
    sink_grp.name = 'Sink_And_Faucet'
    # Sink basin walls & bottom
    add_box(sink_grp.entities, 110, 1200, ct_z - 190, 400, 600, 15,  mat_steel_dark, 'Sink_Bottom')
    add_box(sink_grp.entities, 110, 1200, ct_z - 175, 15,  600, 215, mat_steel,      'Sink_Wall_Back')
    add_box(sink_grp.entities, 495, 1200, ct_z - 175, 15,  600, 215, mat_steel,      'Sink_Wall_Front')
    add_box(sink_grp.entities, 125, 1200, ct_z - 175, 370, 15,  215, mat_steel,      'Sink_Wall_Left')
    add_box(sink_grp.entities, 125, 1785, ct_z - 175, 370, 15,  215, mat_steel,      'Sink_Wall_Right')
    # Drain
    add_cylinder(sink_grp.entities, 310, 1500, ct_z - 174, 32, 4, mat_black, 'Sink_Drain')

    # Gooseneck faucet
    fx = 65
    fy = 1500
    fz = ct_z + ct_h
    add_cylinder(sink_grp.entities, fx, fy, fz, 22, 18, mat_black, 'Faucet_Base')
    add_cylinder(sink_grp.entities, fx, fy, fz + 18, 11, 240, mat_black, 'Faucet_Stem')
    add_box(sink_grp.entities, fx, fy - 11, fz + 245, 190, 22, 22, mat_black, 'Faucet_Arch_Top')
    add_cylinder(sink_grp.entities, fx + 180, fy, fz + 185, 10, 65, mat_black, 'Faucet_Spout')
    add_cylinder(sink_grp.entities, fx, fy + 42, fz + 35, 7, 50, mat_black, 'Faucet_Handle')

    # 8. Black Induction Cooktop + Range Hood
    cook_grp = ents.add_group
    cook_grp.name = 'Induction_And_Hood'
    # 4-burner black glass induction cooktop on back run
    add_box(cook_grp.entities, 1550, 2260, ct_z + ct_h, 640, 480, 14, mat_black, 'Induction_Plate')
    burners = [[1710, 2380, 85], [2030, 2380, 75], [1710, 2610, 75], [2030, 2610, 95]]
    burners.each_with_index do |(bx, by, br), idx|
      add_cylinder(cook_grp.entities, bx, by, ct_z + ct_h + 14, br, 2, mat_steel_dark, "Burner_Ring_#{idx + 1}")
    end

    # Slim stainless/matte-black chimney range hood
    add_box(cook_grp.entities, 1540, 2330, 1550, 660, 470, 80,  mat_steel_dark, 'Hood_Canopy')
    add_box(cook_grp.entities, 1730, 2530, 1630, 280, 270, 770, mat_steel_dark, 'Hood_Chimney')

    # 9. Upper Cabinets (Muted Sage + vertical door seams + slim handles)
    up_grp = ents.add_group
    up_grp.name = 'Upper_Cabinets'
    up_z = 1500
    up_h = 780
    up_d = 350

    # Left section (X=0..1540)
    add_box(up_grp.entities, 0, room_d - up_d, up_z, 1540, up_d, up_h, mat_sage, 'Upper_Body_Left')
    3.times do |i|
      dw = 1540 / 3.0
      dx = i * dw
      add_box(up_grp.entities, dx + 3, room_d - up_d - 18, up_z + 4, dw - 6, 18, up_h - 8, mat_sage, "Upper_Door_L_#{i + 1}")
      add_box(up_grp.entities, dx + dw / 2 - 45, room_d - up_d - 32, up_z + 32, 90, 14, 10, mat_black, "Upper_Handle_L_#{i + 1}")
    end

    # Right section (X=2200..2700)
    add_box(up_grp.entities, 2200, room_d - up_d, up_z, 500, up_d, up_h, mat_sage, 'Upper_Body_Right')
    add_box(up_grp.entities, 2204, room_d - up_d - 18, up_z + 4, 492, 18, up_h - 8, mat_sage, 'Upper_Door_R_1')
    add_box(up_grp.entities, 2200 + 205, room_d - up_d - 32, up_z + 32, 90, 14, 10, mat_black, 'Upper_Handle_R_1')

    # 10. Floating Wooden Wall Shelf with Subtle Decor Blocks (Left Wall)
    shelf_grp = ents.add_group
    shelf_grp.name = 'Floating_Shelf_Decor'
    add_box(shelf_grp.entities, 0, 220, 1480, 210, 620, 36, mat_wood_dark, 'Floating_Shelf')
    # Decor items
    add_cylinder(shelf_grp.entities, 105, 360, 1516, 42, 140, mat_ceramic,    'Decor_Vase_Tall')
    add_cylinder(shelf_grp.entities, 105, 490, 1516, 36,  85, mat_terracotta, 'Decor_Jar_Small')
    add_box(shelf_grp.entities,      70,  620, 1516, 70,  90, 130, mat_ceramic,   'Decor_Canister')
    add_cylinder(shelf_grp.entities, 105, 760, 1516, 34,  60, mat_terracotta, 'Decor_Planter_Pot')
    add_cylinder(shelf_grp.entities, 105, 760, 1576, 46,  65, mat_plant,      'Decor_Plant_Foliage')

    # 11. Brushed Stainless Refrigerator (X=2740..3560, Y=2080..2800, Z=0..1850)
    fridge_grp = ents.add_group
    fridge_grp.name = 'Stainless_Refrigerator'
    fx0 = 2740
    fy0 = 2080
    fw  = 820
    fd  = 720
    fh  = 1850
    # Main cabinet body
    add_box(fridge_grp.entities, fx0, fy0 + 60, 0, fw, fd - 60, fh, mat_steel_dark, 'Fridge_Body')
    # Side-by-side / French doors (lower freezer + upper doors)
    add_box(fridge_grp.entities, fx0 + 4,       fy0, 20,  fw - 8,     60, 560,  mat_steel, 'Fridge_Freezer_Drawer')
    add_box(fridge_grp.entities, fx0 + 4,       fy0, 590, fw / 2 - 6, 60, 1245, mat_steel, 'Fridge_Door_Left')
    add_box(fridge_grp.entities, fx0 + fw / 2 + 2, fy0, 590, fw / 2 - 6, 60, 1245, mat_steel, 'Fridge_Door_Right')
    # Vertical brushed handles
    add_box(fridge_grp.entities, fx0 + fw / 2 - 42, fy0 - 30, 820, 18, 30, 420, mat_black, 'Fridge_Handle_L')
    add_box(fridge_grp.entities, fx0 + fw / 2 + 24, fy0 - 30, 820, 18, 30, 420, mat_black, 'Fridge_Handle_R')
    add_box(fridge_grp.entities, fx0 + fw / 2 - 190, fy0 - 30, 505, 380, 30, 18, mat_black, 'Fridge_Handle_Freezer')

    # 12. Warm Wood Dining Table / Island + 2 Minimalist Chairs
    table_grp = ents.add_group
    table_grp.name = 'Dining_Table_And_Chairs'
    tx = 1520
    ty = 640
    tw = 1220
    td = 680
    th = 740
    top_t = 38
    leg_s = 54

    # Tabletop
    add_box(table_grp.entities, tx, ty, th - top_t, tw, td, top_t, mat_wood_light, 'Table_Top')
    # 4 legs
    [[tx + 45, ty + 45], [tx + tw - 45 - leg_s, ty + 45],
     [tx + 45, ty + td - 45 - leg_s], [tx + tw - 45 - leg_s, ty + td - 45 - leg_s]].each_with_index do |(lx, ly), i|
      add_box(table_grp.entities, lx, ly, 0, leg_s, leg_s, th - top_t, mat_wood_dark, "Table_Leg_#{i + 1}")
    end

    # 2 Minimalist Chairs facing the kitchen
    [1680, 2180].each_with_index do |cx, idx|
      c_grp = table_grp.entities.add_group
      c_grp.name = "Minimalist_Chair_#{idx + 1}"
      cy = 240
      cw = 420
      cd = 420
      seat_z = 440
      # Legs
      add_box(c_grp.entities, cx,           cy,           0, 32, 32, seat_z, mat_wood_dark)
      add_box(c_grp.entities, cx + cw - 32, cy,           0, 32, 32, seat_z, mat_wood_dark)
      add_box(c_grp.entities, cx,           cy + cd - 32, 0, 32, 32, seat_z, mat_wood_dark)
      add_box(c_grp.entities, cx + cw - 32, cy + cd - 32, 0, 32, 32, seat_z, mat_wood_dark)
      # Seat
      add_box(c_grp.entities, cx - 8, cy - 8, seat_z, cw + 16, cd + 16, 28, mat_wood_light)
      # Backrest posts & curved-look slat
      add_box(c_grp.entities, cx,           cy, seat_z + 28, 32, 32, 320, mat_wood_dark)
      add_box(c_grp.entities, cx + cw - 32, cy, seat_z + 28, 32, 32, 320, mat_wood_dark)
      add_box(c_grp.entities, cx,           cy, seat_z + 250, cw, 28, 95, mat_sage)
    end

    model.commit_operation
    view = model.active_view
    view.zoom_extents
    puts 'Shinbong Xi 1st Complex (33py) L-shaped kitchen built successfully!'
  end
end

ShinbongXiKitchen.build
