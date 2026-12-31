// What a provider needs to know before accepting. Answers travel with the request as notes.
export type Question={id:string;label:string;options?:string[];placeholder?:string;required?:boolean}
const pick=(id:string,label:string,options:string[],required=true):Question=>({id,label,options,required})
const say=(id:string,label:string,placeholder:string,required=true):Question=>({id,label,placeholder,required})

const HOME=pick('home','Type of place',['Apartment','House','Townhome','Office'])
const SIZE=pick('size','Size',['Studio','1 bedroom','2 bedrooms','3 bedrooms','4 or more'])
const PEOPLE=pick('people','How many people?',['1','2','3 to 5','6 or more'])
const HOURS=pick('hours','How long do you need?',['2 hours','4 hours','6 hours','Full day'])
const VEHICLE=say('vehicle','Year, make and model','2021 Honda Accord')
const PARKED=pick('parked','Where is the vehicle?',['Driveway','Street','Garage','Parking lot'])
const PETS=pick('pets','Pets at the location?',['No pets','Dog','Cat','Other'])
const ISSUE=say('issue','What is going on?','Describe the problem')
const STAIRS=pick('stairs','Stairs or elevator?',['Ground floor','Stairs','Elevator'])
const LOAD=pick('load','How much is there?',['A few items','One room','2 to 3 rooms','Whole home'])
const GUESTS=pick('guests','Guest count',['Under 25','25 to 50','50 to 100','Over 100'])
const EVENT=say('event','Type of event','Birthday, wedding, corporate…')
const YARD=pick('yard','Yard size',['Small','Medium','Large','Over an acre'])
const GOAL=say('goal','What do you want done?','Tell your provider what a good result looks like')
const DEVICE=say('device','Which device or brand?','Samsung TV, iPhone 17, eero…')
const LEVEL=pick('level','Experience level',['Beginner','Some experience','Advanced'])
const CARE=say('care','Anything to know about their care?','Mobility, routine, allergies')

const BY_SERVICE:Record<string,Question[]>={
 deep_clean:[HOME,SIZE,PETS],standard_clean:[HOME,SIZE,PETS],move_clean:[HOME,SIZE,pick('empty','Is the place empty?',['Yes','Partly','No'])],
 laundry_fold:[pick('loads','How many loads?',['1 to 2','3 to 4','5 or more']),say('detergent','Detergent or allergy notes','Fragrance free',false)],home_organization:[say('area','Which area?','Closet, garage, kitchen…'),SIZE],trash_bin:[pick('bins','How many bins?',['1','2','3 or more'])],
 handyman:[ISSUE,pick('materials','Who has the materials?',['I have them','Provider brings them','Not sure'])],plumbing:[ISSUE,pick('water','Is water leaking now?',['Yes','No'])],electrician:[ISSUE,pick('power','Is the power out?',['Whole place','One area','No'])],
 hvac:[pick('need','What do you need?',['No cooling','No heat','Tune-up','Other']),ISSUE],appliance:[say('appliance','Appliance and brand','LG refrigerator'),ISSUE],furniture_assembly:[say('item','What needs assembly?','IKEA dresser'),pick('pieces','How many pieces?',['1','2 to 3','4 or more'])],
 lawn_cut:[YARD,pick('grass','Grass height',['Under 6 inches','6 to 12 inches','Over 12 inches'])],landscaping:[YARD,GOAL],pressure_wash:[say('surface','What needs washing?','Driveway, siding, deck…'),pick('spigot','Outdoor water available?',['Yes','No'])],gutter_clean:[pick('stories','How many stories?',['1','2','3 or more'])],junk_removal:[LOAD,STAIRS],snow_storm:[ISSUE,YARD],
 mobile_detail:[VEHICLE,PARKED],oil_change:[VEHICLE,PARKED],battery_replace:[VEHICLE,PARKED],tire_help:[VEHICLE,pick('spare','Do you have a spare?',['Yes','No','Not sure']),PARKED],diagnostic:[VEHICLE,ISSUE],car_wash:[VEHICLE,PARKED],
 moving_labor:[LOAD,STAIRS],pickup_delivery:[say('pickup','Pickup address','Street, city'),say('item','What are we moving?','Item and size')],courier:[say('dropoff','Drop-off address','Street, city'),say('item','What are we delivering?','Documents, package…')],haul_dump:[LOAD,STAIRS],packing:[LOAD,pick('boxes','Need boxes?',['Yes','No'])],assembly_delivery:[say('pickup','Pickup address','Store and city'),say('item','What are we assembling?','Item and brand')],
 barber:[PEOPLE,say('style','Style you want','Low fade, line-up…')],makeup:[PEOPLE,EVENT],hair_styling:[PEOPLE,say('style','Style you want','Silk press, braids…')],nails:[PEOPLE,pick('nails','Service',['Manicure','Pedicure','Both'])],wardrobe:[EVENT,GOAL],personal_assistant:[HOURS,GOAL],
 babysitter:[pick('children','How many children?',['1','2','3 or more']),HOURS,CARE],elder_companion:[HOURS,CARE],dog_walk:[pick('dogs','How many dogs?',['1','2','3 or more']),say('temper','Anything about your dog?','Breed, leash habits',false)],pet_sitting:[say('pet','Pet type and routine','Two cats, fed at 7'),HOURS],house_sitting:[say('dates','Which dates?','June 4 to 8'),PETS],family_runner:[HOURS,GOAL],
 bartender:[GUESTS,EVENT,HOURS],server_staff:[GUESTS,EVENT,HOURS],private_chef:[GUESTS,say('menu','Menu or allergies','Seafood, no nuts')],event_setup:[GUESTS,EVENT],event_cleanup:[GUESTS,EVENT],host_concierge:[GUESTS,EVENT,HOURS],
 admin_assistant:[HOURS,GOAL],brand_ambassador:[EVENT,HOURS],merchandising:[say('store','Store and product','Retailer and brand'),HOURS],business_runner:[HOURS,GOAL],temp_staff:[PEOPLE,say('role','Role needed','Front desk, warehouse…'),HOURS],notary:[pick('documents','How many documents?',['1','2 to 3','4 or more']),pick('signers','How many signers?',['1','2','3 or more'])],
 wifi_setup:[ISSUE,DEVICE],tv_mount:[pick('tv','TV size',['Under 50 in','50 to 65 in','Over 65 in']),pick('wall','Wall type',['Drywall','Brick','Concrete','Not sure']),pick('mount','Do you have a mount?',['Yes','No'])],smart_home:[DEVICE,GOAL],computer_help:[DEVICE,ISSUE],phone_setup:[DEVICE,GOAL],gaming_setup:[DEVICE,GOAL],
 massage:[PEOPLE,pick('pressure','Pressure',['Light','Medium','Deep'])],personal_training:[LEVEL,GOAL],yoga:[PEOPLE,LEVEL],stretch_recovery:[GOAL],meal_prep:[PEOPLE,say('diet','Diet or allergies','High protein, no dairy')],wellness_companion:[HOURS,CARE],
 lifestyle_concierge:[HOURS,GOAL],home_manager:[HOME,GOAL],travel_assist:[say('flight','Flight or departure time','Delta 123, 3:40 PM'),GOAL],urgent_request:[GOAL],vip_event_support:[GUESTS,EVENT],estate_concierge:[HOME,GOAL],
}
export const questionsFor=(serviceId:string):Question[]=>BY_SERVICE[serviceId]||[GOAL]
export const servicesWithQuestions=Object.keys(BY_SERVICE)
export const missingAnswers=(serviceId:string,answers:Record<string,string>)=>questionsFor(serviceId).filter(q=>q.required&&!answers[q.id]?.trim())
export const answersToNotes=(serviceId:string,answers:Record<string,string>,extra:string)=>
 [...questionsFor(serviceId).filter(q=>answers[q.id]?.trim()).map(q=>`${q.label.replace(/\?$/,'')}: ${answers[q.id].trim()}`),extra.trim()&&`Notes: ${extra.trim()}`].filter(Boolean).join('\n')
