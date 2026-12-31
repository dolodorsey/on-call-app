// 2027-launch-v1: approved read-only pricing reference. NOT a checkout source.
// Release gate: render and validate on the correct brand deployment; no bookings enabled here.
import React from 'react'
type Rate = {type:string; profession:string; service:string; min:number|null; max:number|null; unit:string; open:boolean; id:string; mode:string}
const rates: Rate[] = [
  {
    "type": "plumber",
    "profession": "Plumber",
    "service": "Diagnostic visit",
    "min": 129,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_plumber_diagnostic_visit",
    "mode": "flat"
  },
  {
    "type": "plumber",
    "profession": "Plumber",
    "service": "Clogged drain",
    "min": 175,
    "max": 250,
    "unit": "range",
    "open": false,
    "id": "oncall_plumber_clogged_drain",
    "mode": "range"
  },
  {
    "type": "plumber",
    "profession": "Plumber",
    "service": "Minor leak repair",
    "min": 150,
    "max": 300,
    "unit": "range",
    "open": false,
    "id": "oncall_plumber_minor_leak_repair",
    "mode": "range"
  },
  {
    "type": "plumber",
    "profession": "Plumber",
    "service": "Toilet repair",
    "min": 150,
    "max": 300,
    "unit": "range",
    "open": false,
    "id": "oncall_plumber_toilet_repair",
    "mode": "range"
  },
  {
    "type": "plumber",
    "profession": "Plumber",
    "service": "Water heater repair",
    "min": 200,
    "max": 500,
    "unit": "starting",
    "open": true,
    "id": "oncall_plumber_water_heater_repair",
    "mode": "starting_at"
  },
  {
    "type": "electrician",
    "profession": "Electrician",
    "service": "Diagnostic visit",
    "min": 129,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_electrician_diagnostic_visit",
    "mode": "flat"
  },
  {
    "type": "electrician",
    "profession": "Electrician",
    "service": "Outlet or switch replacement",
    "min": 125,
    "max": 175,
    "unit": "range",
    "open": false,
    "id": "oncall_electrician_outlet_or_switch_replacement",
    "mode": "range"
  },
  {
    "type": "electrician",
    "profession": "Electrician",
    "service": "Light fixture installation",
    "min": 150,
    "max": 250,
    "unit": "range",
    "open": false,
    "id": "oncall_electrician_light_fixture_installation",
    "mode": "range"
  },
  {
    "type": "electrician",
    "profession": "Electrician",
    "service": "Breaker repair",
    "min": 175,
    "max": 400,
    "unit": "range",
    "open": false,
    "id": "oncall_electrician_breaker_repair",
    "mode": "range"
  },
  {
    "type": "electrician",
    "profession": "Electrician",
    "service": "General electrical labor",
    "min": 125,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_electrician_general_electrical_labor",
    "mode": "unit_rate"
  },
  {
    "type": "hvac_technician",
    "profession": "HVAC Technician",
    "service": "Diagnostic visit",
    "min": 129,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_hvac_technician_diagnostic_visit",
    "mode": "flat"
  },
  {
    "type": "hvac_technician",
    "profession": "HVAC Technician",
    "service": "AC tune-up",
    "min": 149,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_hvac_technician_ac_tune_up",
    "mode": "flat"
  },
  {
    "type": "hvac_technician",
    "profession": "HVAC Technician",
    "service": "Heating tune-up",
    "min": 149,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_hvac_technician_heating_tune_up",
    "mode": "flat"
  },
  {
    "type": "hvac_technician",
    "profession": "HVAC Technician",
    "service": "AC or heating repair",
    "min": 200,
    "max": 600,
    "unit": "starting",
    "open": true,
    "id": "oncall_hvac_technician_ac_or_heating_repair",
    "mode": "starting_at"
  },
  {
    "type": "locksmith",
    "profession": "Locksmith",
    "service": "Home lockout",
    "min": 125,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_locksmith_home_lockout",
    "mode": "flat"
  },
  {
    "type": "locksmith",
    "profession": "Locksmith",
    "service": "Rekeying",
    "min": 45,
    "max": null,
    "unit": "per lock",
    "open": false,
    "id": "oncall_locksmith_rekeying",
    "mode": "unit_rate"
  },
  {
    "type": "locksmith",
    "profession": "Locksmith",
    "service": "Lock replacement",
    "min": 125,
    "max": 225,
    "unit": "range",
    "open": false,
    "id": "oncall_locksmith_lock_replacement",
    "mode": "range"
  },
  {
    "type": "locksmith",
    "profession": "Locksmith",
    "service": "Smart lock installation",
    "min": 150,
    "max": 250,
    "unit": "range",
    "open": false,
    "id": "oncall_locksmith_smart_lock_installation",
    "mode": "range"
  },
  {
    "type": "handyman",
    "profession": "Handyman",
    "service": "First hour",
    "min": 99,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_handyman_first_hour",
    "mode": "flat"
  },
  {
    "type": "handyman",
    "profession": "Handyman",
    "service": "Additional labor",
    "min": 85,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_handyman_additional_labor",
    "mode": "unit_rate"
  },
  {
    "type": "handyman",
    "profession": "Handyman",
    "service": "Furniture assembly",
    "min": 75,
    "max": 200,
    "unit": "range",
    "open": false,
    "id": "oncall_handyman_furniture_assembly",
    "mode": "range"
  },
  {
    "type": "handyman",
    "profession": "Handyman",
    "service": "TV mounting",
    "min": 125,
    "max": 200,
    "unit": "range",
    "open": false,
    "id": "oncall_handyman_tv_mounting",
    "mode": "range"
  },
  {
    "type": "handyman",
    "profession": "Handyman",
    "service": "General repairs",
    "min": 99,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_handyman_general_repairs",
    "mode": "starting_at"
  },
  {
    "type": "appliance_technician",
    "profession": "Appliance Repair Technician",
    "service": "Diagnostic visit",
    "min": 99,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_appliance_technician_diagnostic_visit",
    "mode": "flat"
  },
  {
    "type": "appliance_technician",
    "profession": "Appliance Repair Technician",
    "service": "Refrigerator repair",
    "min": 175,
    "max": 450,
    "unit": "starting",
    "open": true,
    "id": "oncall_appliance_technician_refrigerator_repair",
    "mode": "starting_at"
  },
  {
    "type": "appliance_technician",
    "profession": "Appliance Repair Technician",
    "service": "Washer repair",
    "min": 150,
    "max": 350,
    "unit": "starting",
    "open": true,
    "id": "oncall_appliance_technician_washer_repair",
    "mode": "starting_at"
  },
  {
    "type": "appliance_technician",
    "profession": "Appliance Repair Technician",
    "service": "Dryer repair",
    "min": 150,
    "max": 350,
    "unit": "starting",
    "open": true,
    "id": "oncall_appliance_technician_dryer_repair",
    "mode": "starting_at"
  },
  {
    "type": "appliance_technician",
    "profession": "Appliance Repair Technician",
    "service": "Oven repair",
    "min": 175,
    "max": 400,
    "unit": "starting",
    "open": true,
    "id": "oncall_appliance_technician_oven_repair",
    "mode": "starting_at"
  },
  {
    "type": "garage_door_technician",
    "profession": "Garage Door Technician",
    "service": "Diagnostic visit",
    "min": 99,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_garage_door_technician_diagnostic_visit",
    "mode": "flat"
  },
  {
    "type": "garage_door_technician",
    "profession": "Garage Door Technician",
    "service": "Garage door repair",
    "min": 150,
    "max": 350,
    "unit": "range",
    "open": false,
    "id": "oncall_garage_door_technician_garage_door_repair",
    "mode": "range"
  },
  {
    "type": "garage_door_technician",
    "profession": "Garage Door Technician",
    "service": "Spring replacement",
    "min": 250,
    "max": 450,
    "unit": "range",
    "open": false,
    "id": "oncall_garage_door_technician_spring_replacement",
    "mode": "range"
  },
  {
    "type": "garage_door_technician",
    "profession": "Garage Door Technician",
    "service": "Opener installation",
    "min": 200,
    "max": 350,
    "unit": "labor",
    "open": false,
    "id": "oncall_garage_door_technician_opener_installation",
    "mode": "unit_rate"
  },
  {
    "type": "house_cleaner",
    "profession": "House Cleaner",
    "service": "Standard cleaning",
    "min": 125,
    "max": 225,
    "unit": "range",
    "open": false,
    "id": "oncall_house_cleaner_standard_cleaning",
    "mode": "range"
  },
  {
    "type": "house_cleaner",
    "profession": "House Cleaner",
    "service": "Deep cleaning",
    "min": 199,
    "max": 450,
    "unit": "range",
    "open": false,
    "id": "oncall_house_cleaner_deep_cleaning",
    "mode": "range"
  },
  {
    "type": "house_cleaner",
    "profession": "House Cleaner",
    "service": "Move-in/move-out cleaning",
    "min": 249,
    "max": 500,
    "unit": "range",
    "open": false,
    "id": "oncall_house_cleaner_move_in_move_out_cleaning",
    "mode": "range"
  },
  {
    "type": "carpet_cleaner",
    "profession": "Carpet Cleaner",
    "service": "Carpet cleaning",
    "min": 50,
    "max": null,
    "unit": "per room",
    "open": false,
    "id": "oncall_carpet_cleaner_carpet_cleaning",
    "mode": "unit_rate"
  },
  {
    "type": "carpet_cleaner",
    "profession": "Carpet Cleaner",
    "service": "Upholstery cleaning",
    "min": 100,
    "max": 175,
    "unit": "range",
    "open": false,
    "id": "oncall_carpet_cleaner_upholstery_cleaning",
    "mode": "range"
  },
  {
    "type": "carpet_cleaner",
    "profession": "Carpet Cleaner",
    "service": "Rug cleaning",
    "min": 1.5,
    "max": null,
    "unit": "per sq ft",
    "open": false,
    "id": "oncall_carpet_cleaner_rug_cleaning",
    "mode": "unit_rate"
  },
  {
    "type": "window_cleaner",
    "profession": "Window Cleaner",
    "service": "Interior windows",
    "min": 8,
    "max": null,
    "unit": "per window",
    "open": false,
    "id": "oncall_window_cleaner_interior_windows",
    "mode": "unit_rate"
  },
  {
    "type": "window_cleaner",
    "profession": "Window Cleaner",
    "service": "Exterior windows",
    "min": 10,
    "max": null,
    "unit": "per window",
    "open": false,
    "id": "oncall_window_cleaner_exterior_windows",
    "mode": "unit_rate"
  },
  {
    "type": "window_cleaner",
    "profession": "Window Cleaner",
    "service": "Whole-home package",
    "min": 149,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_window_cleaner_whole_home_package",
    "mode": "starting_at"
  },
  {
    "type": "pressure_washing",
    "profession": "Pressure Washing Specialist",
    "service": "Driveway",
    "min": 149,
    "max": 225,
    "unit": "range",
    "open": false,
    "id": "oncall_pressure_washing_driveway",
    "mode": "range"
  },
  {
    "type": "pressure_washing",
    "profession": "Pressure Washing Specialist",
    "service": "Patio",
    "min": 149,
    "max": 250,
    "unit": "range",
    "open": false,
    "id": "oncall_pressure_washing_patio",
    "mode": "range"
  },
  {
    "type": "pressure_washing",
    "profession": "Pressure Washing Specialist",
    "service": "House exterior",
    "min": 249,
    "max": 500,
    "unit": "range",
    "open": false,
    "id": "oncall_pressure_washing_house_exterior",
    "mode": "range"
  },
  {
    "type": "pest_control",
    "profession": "Pest Control Specialist",
    "service": "General insect treatment",
    "min": 125,
    "max": 175,
    "unit": "range",
    "open": false,
    "id": "oncall_pest_control_general_insect_treatment",
    "mode": "range"
  },
  {
    "type": "pest_control",
    "profession": "Pest Control Specialist",
    "service": "Rodent treatment",
    "min": 199,
    "max": 350,
    "unit": "starting",
    "open": true,
    "id": "oncall_pest_control_rodent_treatment",
    "mode": "starting_at"
  },
  {
    "type": "pest_control",
    "profession": "Pest Control Specialist",
    "service": "Preventative treatment",
    "min": 79,
    "max": 125,
    "unit": "range",
    "open": false,
    "id": "oncall_pest_control_preventative_treatment",
    "mode": "range"
  },
  {
    "type": "junk_removal",
    "profession": "Junk Removal Specialist",
    "service": "Single item",
    "min": 99,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_junk_removal_single_item",
    "mode": "flat"
  },
  {
    "type": "junk_removal",
    "profession": "Junk Removal Specialist",
    "service": "Small load",
    "min": 175,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_junk_removal_small_load",
    "mode": "flat"
  },
  {
    "type": "junk_removal",
    "profession": "Junk Removal Specialist",
    "service": "Medium load",
    "min": 299,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_junk_removal_medium_load",
    "mode": "flat"
  },
  {
    "type": "junk_removal",
    "profession": "Junk Removal Specialist",
    "service": "Full property cleanout",
    "min": 599,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_junk_removal_full_property_cleanout",
    "mode": "starting_at"
  },
  {
    "type": "professional_organizer",
    "profession": "Professional Organizer",
    "service": "Hourly organization",
    "min": 75,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_professional_organizer_hourly_organization",
    "mode": "unit_rate"
  },
  {
    "type": "professional_organizer",
    "profession": "Professional Organizer",
    "service": "Closet organization",
    "min": 199,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_professional_organizer_closet_organization",
    "mode": "starting_at"
  },
  {
    "type": "professional_organizer",
    "profession": "Professional Organizer",
    "service": "Garage organization",
    "min": 349,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_professional_organizer_garage_organization",
    "mode": "starting_at"
  },
  {
    "type": "landscaper",
    "profession": "Landscaper",
    "service": "Lawn mowing, small yard",
    "min": 65,
    "max": 95,
    "unit": "range",
    "open": false,
    "id": "oncall_landscaper_lawn_mowing_small_yard",
    "mode": "range"
  },
  {
    "type": "landscaper",
    "profession": "Landscaper",
    "service": "Mowing and edging",
    "min": 95,
    "max": 125,
    "unit": "range",
    "open": false,
    "id": "oncall_landscaper_mowing_and_edging",
    "mode": "range"
  },
  {
    "type": "landscaper",
    "profession": "Landscaper",
    "service": "Yard cleanup",
    "min": 175,
    "max": 350,
    "unit": "range",
    "open": false,
    "id": "oncall_landscaper_yard_cleanup",
    "mode": "range"
  },
  {
    "type": "landscaper",
    "profession": "Landscaper",
    "service": "Planting",
    "min": 85,
    "max": null,
    "unit": "hourly + materials",
    "open": false,
    "id": "oncall_landscaper_planting",
    "mode": "unit_rate"
  },
  {
    "type": "tree_service",
    "profession": "Tree Service Professional",
    "service": "Tree trimming",
    "min": 250,
    "max": 750,
    "unit": "starting",
    "open": true,
    "id": "oncall_tree_service_tree_trimming",
    "mode": "starting_at"
  },
  {
    "type": "tree_service",
    "profession": "Tree Service Professional",
    "service": "Tree removal",
    "min": 500,
    "max": 2000,
    "unit": "starting",
    "open": true,
    "id": "oncall_tree_service_tree_removal",
    "mode": "starting_at"
  },
  {
    "type": "tree_service",
    "profession": "Tree Service Professional",
    "service": "Stump grinding",
    "min": 175,
    "max": 400,
    "unit": "range",
    "open": false,
    "id": "oncall_tree_service_stump_grinding",
    "mode": "range"
  },
  {
    "type": "gutter_specialist",
    "profession": "Gutter Specialist",
    "service": "Single-story cleaning",
    "min": 149,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_gutter_specialist_single_story_cleaning",
    "mode": "flat"
  },
  {
    "type": "gutter_specialist",
    "profession": "Gutter Specialist",
    "service": "Two-story cleaning",
    "min": 225,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_gutter_specialist_two_story_cleaning",
    "mode": "flat"
  },
  {
    "type": "gutter_specialist",
    "profession": "Gutter Specialist",
    "service": "Gutter repair",
    "min": 175,
    "max": null,
    "unit": "starting",
    "open": true,
    "id": "oncall_gutter_specialist_gutter_repair",
    "mode": "starting_at"
  },
  {
    "type": "pool_technician",
    "profession": "Pool Technician",
    "service": "Standard pool cleaning",
    "min": 95,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_pool_technician_standard_pool_cleaning",
    "mode": "flat"
  },
  {
    "type": "pool_technician",
    "profession": "Pool Technician",
    "service": "Pool equipment diagnostic",
    "min": 129,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_pool_technician_pool_equipment_diagnostic",
    "mode": "flat"
  },
  {
    "type": "pool_technician",
    "profession": "Pool Technician",
    "service": "Equipment maintenance",
    "min": 150,
    "max": 350,
    "unit": "starting",
    "open": true,
    "id": "oncall_pool_technician_equipment_maintenance",
    "mode": "starting_at"
  },
  {
    "type": "pool_technician",
    "profession": "Pool Technician",
    "service": "Weekly maintenance",
    "min": 299,
    "max": null,
    "unit": "monthly starting",
    "open": true,
    "id": "oncall_pool_technician_weekly_maintenance",
    "mode": "starting_at"
  },
  {
    "type": "painter",
    "profession": "Painter",
    "service": "Single room",
    "min": 250,
    "max": 450,
    "unit": "range",
    "open": false,
    "id": "oncall_painter_single_room",
    "mode": "range"
  },
  {
    "type": "painter",
    "profession": "Painter",
    "service": "Interior painting",
    "min": 2.5,
    "max": null,
    "unit": "per sq ft starting",
    "open": true,
    "id": "oncall_painter_interior_painting",
    "mode": "starting_at"
  },
  {
    "type": "painter",
    "profession": "Painter",
    "service": "Exterior painting",
    "min": null,
    "max": null,
    "unit": "quote",
    "open": false,
    "id": "oncall_painter_exterior_painting",
    "mode": "request_quote"
  },
  {
    "type": "carpenter",
    "profession": "Carpenter",
    "service": "General carpentry",
    "min": 95,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_carpenter_general_carpentry",
    "mode": "unit_rate"
  },
  {
    "type": "carpenter",
    "profession": "Carpenter",
    "service": "Shelving installation",
    "min": 150,
    "max": 350,
    "unit": "range",
    "open": false,
    "id": "oncall_carpenter_shelving_installation",
    "mode": "range"
  },
  {
    "type": "carpenter",
    "profession": "Carpenter",
    "service": "Custom cabinetry",
    "min": null,
    "max": null,
    "unit": "quote",
    "open": false,
    "id": "oncall_carpenter_custom_cabinetry",
    "mode": "request_quote"
  },
  {
    "type": "flooring_specialist",
    "profession": "Flooring Specialist",
    "service": "Laminate installation",
    "min": 3,
    "max": null,
    "unit": "per sq ft labor starting",
    "open": true,
    "id": "oncall_flooring_specialist_laminate_installation",
    "mode": "starting_at"
  },
  {
    "type": "flooring_specialist",
    "profession": "Flooring Specialist",
    "service": "Hardwood installation",
    "min": 5,
    "max": null,
    "unit": "per sq ft labor starting",
    "open": true,
    "id": "oncall_flooring_specialist_hardwood_installation",
    "mode": "starting_at"
  },
  {
    "type": "flooring_specialist",
    "profession": "Flooring Specialist",
    "service": "Tile installation",
    "min": 7,
    "max": null,
    "unit": "per sq ft labor starting",
    "open": true,
    "id": "oncall_flooring_specialist_tile_installation",
    "mode": "starting_at"
  },
  {
    "type": "flooring_specialist",
    "profession": "Flooring Specialist",
    "service": "Carpet installation",
    "min": null,
    "max": null,
    "unit": "quote",
    "open": false,
    "id": "oncall_flooring_specialist_carpet_installation",
    "mode": "request_quote"
  },
  {
    "type": "roofing_specialist",
    "profession": "Roofing Specialist",
    "service": "Roof inspection",
    "min": 149,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_roofing_specialist_roof_inspection",
    "mode": "flat"
  },
  {
    "type": "roofing_specialist",
    "profession": "Roofing Specialist",
    "service": "Minor roof repair",
    "min": 299,
    "max": 650,
    "unit": "range",
    "open": false,
    "id": "oncall_roofing_specialist_minor_roof_repair",
    "mode": "range"
  },
  {
    "type": "roofing_specialist",
    "profession": "Roofing Specialist",
    "service": "Major roof repair",
    "min": null,
    "max": null,
    "unit": "quote",
    "open": false,
    "id": "oncall_roofing_specialist_major_roof_repair",
    "mode": "request_quote"
  },
  {
    "type": "drywall_specialist",
    "profession": "Drywall Specialist",
    "service": "Small patch",
    "min": 125,
    "max": 175,
    "unit": "range",
    "open": false,
    "id": "oncall_drywall_specialist_small_patch",
    "mode": "range"
  },
  {
    "type": "drywall_specialist",
    "profession": "Drywall Specialist",
    "service": "Medium repair",
    "min": 200,
    "max": 350,
    "unit": "range",
    "open": false,
    "id": "oncall_drywall_specialist_medium_repair",
    "mode": "range"
  },
  {
    "type": "drywall_specialist",
    "profession": "Drywall Specialist",
    "service": "Drywall installation",
    "min": null,
    "max": null,
    "unit": "quote",
    "open": false,
    "id": "oncall_drywall_specialist_drywall_installation",
    "mode": "request_quote"
  },
  {
    "type": "home_technology",
    "profession": "Home Technology Installer",
    "service": "Wi-Fi setup",
    "min": 99,
    "max": null,
    "unit": "flat",
    "open": false,
    "id": "oncall_home_technology_wi_fi_setup",
    "mode": "flat"
  },
  {
    "type": "home_technology",
    "profession": "Home Technology Installer",
    "service": "Smart device installation",
    "min": 99,
    "max": null,
    "unit": "per device",
    "open": false,
    "id": "oncall_home_technology_smart_device_installation",
    "mode": "unit_rate"
  },
  {
    "type": "home_technology",
    "profession": "Home Technology Installer",
    "service": "Security camera installation",
    "min": 149,
    "max": null,
    "unit": "per camera",
    "open": false,
    "id": "oncall_home_technology_security_camera_installation",
    "mode": "unit_rate"
  },
  {
    "type": "home_technology",
    "profession": "Home Technology Installer",
    "service": "TV mounting",
    "min": 125,
    "max": 200,
    "unit": "range",
    "open": false,
    "id": "oncall_home_technology_tv_mounting",
    "mode": "range"
  },
  {
    "type": "mover",
    "profession": "Moving Professional",
    "service": "One mover, labor only",
    "min": 65,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_mover_one_mover_labor_only",
    "mode": "unit_rate"
  },
  {
    "type": "mover",
    "profession": "Moving Professional",
    "service": "Two movers, labor only",
    "min": 119,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_mover_two_movers_labor_only",
    "mode": "unit_rate"
  },
  {
    "type": "mover",
    "profession": "Moving Professional",
    "service": "Three movers, labor only",
    "min": 169,
    "max": null,
    "unit": "hourly",
    "open": false,
    "id": "oncall_mover_three_movers_labor_only",
    "mode": "unit_rate"
  },
  {
    "type": "mover",
    "profession": "Moving Professional",
    "service": "Packing assistance",
    "min": 65,
    "max": null,
    "unit": "hourly per person",
    "open": false,
    "id": "oncall_mover_packing_assistance",
    "mode": "unit_rate"
  }
]
const guidance: [string,number|null,string][] = [
  [
    "Skilled repairs dispatch minimum",
    99,
    "USD / visit"
  ],
  [
    "Same-day priority",
    35,
    "USD"
  ],
  [
    "Emergency dispatch",
    75,
    "USD"
  ],
  [
    "Overnight emergency",
    125,
    "USD"
  ],
  [
    "Holiday surcharge",
    0.25,
    "percent"
  ],
  [
    "Extended travel",
    2,
    "USD / mile outside zone"
  ],
  [
    "Moving minimum",
    2,
    "hours"
  ],
  [
    "Parts/materials",
    null,
    "Separate customer approval; excluded from labor commission"
  ],
  [
    "Disposal fees",
    null,
    "Actual requirement; separate approval"
  ],
  [
    "Diagnostic credit",
    null,
    "Credit toward qualifying completed repair"
  ]
]
const money=(v:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number.isInteger(v)?0:2}).format(v)
function display(r:Rate):string {
 if(r.min===null) return 'Request a quote'
 const amount=r.max!==null ? money(r.min)+'–'+money(r.max)+(r.open?'+':'') : (r.open?'From ':'')+money(r.min);
 const suffix=r.unit==='range'||r.unit==='flat'||r.unit==='starting'?'': ' / '+r.unit.replace(/ starting$/, '')
 return amount+suffix
}
export default function ApprovedPricing(){
 const professions=Array.from(new Set(rates.map(r=>r.profession)))
 return <main style={{maxWidth:900,margin:'0 auto',padding:'32px 20px',color:'#f5f5f5',background:'#111',minHeight:'100vh',fontFamily:'inherit'}}>
 <h1 style={{color:'#2a62e4',fontSize:32,marginBottom:8}}>ON CALL Pricing</h1>
 <p>Atlanta · 2027 launch pricing reference</p>
 <p>Suggested rates only. Final price depends on service scope and provider confirmation. No booking or payment is created from this guide.</p>
 {professions.map(profession=><section key={profession} aria-label={profession} style={{marginTop:28}}>
 <h2 style={{fontSize:20,marginBottom:8}}>{profession}</h2>
 <dl style={{margin:0}}>{rates.filter(r=>r.profession===profession).map(r=><div key={r.id} style={{display:'flex',justifyContent:'space-between',gap:20,padding:'12px 0',borderBottom:'1px solid #333'}}><dt>{r.service}</dt><dd style={{margin:0,textAlign:'right',fontWeight:600}}>{display(r)}</dd></div>)}</dl>
 </section>)}
 <section style={{marginTop:32}} aria-label="Fees and policies"><h2>Fees, packages and policies</h2><dl style={{margin:0}}>{guidance.map(([label,value,unit])=><div key={label} style={{display:'flex',justifyContent:'space-between',gap:20,padding:'12px 0',borderBottom:'1px solid #333'}}><dt>{label}</dt><dd style={{margin:0,textAlign:'right'}}>{value===null?unit:unit.includes('percent')?String(Math.round(value*100))+'%'+(unit==='percent'?'':' '+unit.replace('percent','').trim()):unit==='hours'?String(value)+' hours':money(value)+(unit==='USD'?'':' · '+unit)}</dd></div>)}</dl></section>
 </main>
}
