import json
L='''A quiet day in the world. Prices stay where they are.|วันนี้โลกเงียบ ราคาของเท่าเดิม
Frost on the coffee hills of Brazil. Beans will cost more here.|น้ำค้างแข็งลงไร่กาแฟที่บราซิล เมล็ดกาแฟที่นี่จะแพงขึ้น
Frost, in Brazil. I have never seen frost. My sister’s coffee already costs more.|น้ำค้างแข็งที่บราซิลโน่น ป้าเกิดมาไม่เคยเห็น แต่กาแฟของน้องสาวป้าขึ้นราคาแล้ว
A good harvest in the highlands of Vietnam. Beans are cheaper.|ที่ราบสูงเวียดนามเก็บกาแฟได้เยอะ เมล็ดถูกลง
They picked so much coffee over there that they cannot store it. Buy now.|ทางโน้นเก็บกาแฟได้จนไม่มีที่เก็บ จะซื้อก็ซื้อตอนนี้แหละ
Ash over Iceland. Planes stay down, and the tourists with them.|เถ้าภูเขาไฟคลุมไอซ์แลนด์ เครื่องบินขึ้นไม่ได้ นักท่องเที่ยวก็มาไม่ได้
A mountain smokes at the other end of the world and my mango customers cannot fly.|ภูเขาพ่นควันอยู่อีกฟากโลก ลูกค้ามะม่วงของป้าเลยบินมาไม่ได้
Long holiday in China. The old town fills with visitors.|จีนหยุดยาว ย่านเมืองเก่าคนแน่น
Holiday crowds. Sell to them, they walk a lot and they are thirsty.|คนมาเที่ยวเยอะ ขายเลย เขาเดินกันทั้งวัน หิวน้ำทั้งนั้น
A dry summer in New Zealand. Milk powder goes up.|นิวซีแลนด์แล้ง นมผงขึ้นราคา
Cows with no grass, far south. So your milk tin costs more. Funny world.|วัวทางใต้โน่นไม่มีหญ้ากิน นมกระป๋องของหนูเลยแพง โลกนี้ก็แปลกดี
A publisher in Paris is in a hurry. Translation pays well this week.|สำนักพิมพ์ในปารีสรีบใช้งาน อาทิตย์นี้ค่าแปลดี
You read French letters for money? Then sit down and read, today they pay.|หนูรับแปลหนังสือใช่ไหม งั้นไปนั่งแปลเลย ช่วงนี้เขาจ่ายดี
A cable broke under the Red Sea. The internet is down on the lane.|สายเคเบิลใต้ทะเลแดงขาด เน็ตในซอยล่ม
My phone shows nothing since morning. I had to talk to people.|มือถือป้าไม่ขึ้นอะไรเลยตั้งแต่เช้า ต้องหันไปคุยกับคนแทน
Fuel goes up in the Persian Gulf. Every delivery costs more.|น้ำมันแถบอ่าวเปอร์เซียขึ้นราคา ค่าส่งของแพงขึ้นทุกเที่ยว
The truck driver asked for more again. So I ask for more again.|คนขับรถส่งของขอขึ้นราคาอีกแล้ว ป้าก็เลยต้องขอขึ้นบ้าง
Hot wind from the west. Everyone wants something with ice.|ลมร้อนพัดมาจากทางตะวันตก ใครๆ ก็อยากกินของใส่น้ำแข็ง
Too hot to stand here. Good day to sell ice, bad day to push a cart.|ร้อนจนยืนไม่ไหว วันนี้เหมาะขายของเย็น ไม่เหมาะเข็นรถ
Storm in the Gulf|พายุในอ่าวไทย
Rain in the north|ฝนตกทางเหนือ
Ships wait at the canal|เรือติดอยู่ที่คลอง
Frost on the coffee hills|น้ำค้างแข็งบนไร่กาแฟ
A good coffee harvest|กาแฟเก็บได้เยอะ
Ash in the sky|เถ้าภูเขาไฟบนฟ้า
A long holiday begins|เริ่มหยุดยาว
Dry fields, less milk|ทุ่งแล้ง นมน้อย
A publisher in a hurry|สำนักพิมพ์รีบใช้งาน
A broken cable|สายเคเบิลขาด
Fuel goes up|น้ำมันขึ้นราคา
Hot wind from the west|ลมร้อนจากตะวันตก
When a storm comes the ferry stops. That is my whole holiday.|พายุมาเรือก็หยุด วันหยุดของผมมีแค่นั้นแหละ
My son crosses the river to school with me. He says I drive too slowly.|ลูกชายนั่งเรือผมข้ามไปโรงเรียน มันบ่นว่าผมขับช้า
I named the spare engine after my wife. She laughed for a week.|ผมเอาชื่อเมียไปตั้งให้เครื่องสำรอง เขาขำอยู่ทั้งอาทิตย์
I photograph doors. People close them when they see me.|เราถ่ายรูปประตู พอคนเห็นเราเขาก็ปิดประตู
A magazine in Paris said no, very politely. I framed the letter.|นิตยสารที่ปารีสปฏิเสธมาอย่างสุภาพมาก เราเลยเอาจดหมายใส่กรอบ
They said yes to the next one. It is a picture of your door.|รูปต่อมาเขารับแล้วนะ เป็นรูปประตูบ้านแก้ว
Eleven hours, and everyone went home. That is a good night.|สิบเอ็ดชั่วโมง ทุกคนได้กลับบ้าน แบบนี้เรียกว่าคืนที่ดี
I sleep while my daughter is at school. We leave notes on the fridge.|ผมนอนตอนลูกไปโรงเรียน เลยเขียนโน้ตแปะตู้เย็นคุยกัน
Today her note said: you look tired, go and drink coffee. So here I am.|วันนี้ลูกเขียนว่า พ่อดูเหนื่อย ไปกินกาแฟนะ ผมก็เลยมา
I taught half this lane to read. The other half pretends.|ครึ่งซอยนี้ครูสอนให้อ่านหนังสือ อีกครึ่งแกล้งอ่านออก
Your Ama and I have not spoken since 1988. It was about a chicken.|ครูกับอาม่าเธอไม่พูดกันตั้งแต่ปี 2531 เรื่องไก่ตัวเดียว
I took her oranges yesterday. She says the chicken was hers. It was.|เมื่อวานครูเอาส้มไปให้ เขาว่าไก่ตัวนั้นของเขา ก็ของเขาจริงๆ
Half the boats on this river run on a bolt from my floor.|เรือครึ่งแม่น้ำนี้วิ่งได้เพราะน็อตจากร้านผม
My brother has the shop next door. Two years without a word.|พี่ชายผมเปิดร้านติดกัน สองปีแล้วไม่พูดกันสักคำ
He came in for a bolt. I did not charge him. He stayed for tea.|เขาเข้ามาหาน็อต ผมไม่คิดเงิน เขาเลยอยู่กินน้ำชา
Exam on Friday. I know everything except the answers.|วันศุกร์สอบ หนูรู้ทุกอย่างยกเว้นคำตอบ
My mother thinks I study law. I study stars.|แม่คิดว่าหนูเรียนกฎหมาย จริงๆ หนูเรียนดาราศาสตร์
I told her. She asked me which one is ours.|หนูบอกแม่แล้ว แม่ถามว่าดวงไหนของบ้านเรา
I know every shortcut. Then they ask for the long way, for the view.|ผมรู้ทางลัดหมด แต่ลูกค้าขอไปทางอ้อม อยากดูวิว
Someone left a ring on my seat. I drove around all night looking for him.|มีคนลืมแหวนไว้บนเบาะ ผมขี่ตามหาทั้งคืน
I found him. She said yes. I am invited.|เจอตัวแล้ว แฟนเขาตอบตกลง ผมได้รับเชิญไปงานด้วย
Sit down and talk|นั่งคุยด้วย
You have talked today|วันนี้คุยกันแล้ว
You have a new friend|ได้เพื่อนใหม่หนึ่งคน
Friend|เพื่อน
A shop worth crossing the river for|ร้านที่คนยอมข้ามแม่น้ำมา
Regulars, a better machine, and one day when the queue does not stop.|มีขาประจำ มีเครื่องดีๆ และมีสักวันที่คิวไม่ขาดสาย
Be known on the lane|เป็นที่รู้จักในซอย
Buy the brass machine|ซื้อเครื่องชงทองเหลือง
At the counter, 7,500 ฿|ที่เคาน์เตอร์ 7,500 บาท
Serve 30 cups in one day|ขายให้ได้ 30 แก้วในวันเดียว
{0} of {1}|{0} จาก {1}
Someone took two ferries to drink a coffee at her counter.|มีคนนั่งเรือสองต่อเพื่อมากินกาแฟที่ร้านนี้
They asked who taught her. She pointed upstairs.|เขาถามว่าใครสอนชง แก้วชี้ขึ้นไปชั้นบน
One song of her own|เพลงของตัวเองหนึ่งเพลง
Practise until the fingers know the way, write it, then play it to the street.|ซ้อมจนนิ้วจำทางได้ แต่งให้จบ แล้วเล่นให้คนทั้งซอยฟัง
Practise the guitar|ซ้อมกีตาร์
Write three verses on the roof|แต่งเพลงสามท่อนบนดาดฟ้า
Play it at the front table|เล่นที่โต๊ะหน้าร้าน
After 16:00|หลัง 16:00
The motorbikes stopped for four minutes.|มอเตอร์ไซค์ทั้งซอยหยุดไปสี่นาที
It was a song about a lane. Everyone in it knew the words by the end.|เป็นเพลงเกี่ยวกับซอยหนึ่ง พอจบเพลง คนในซอยก็ร้องตามได้หมด
Take Ama to the river mouth|พาอาม่าไปปากแม่น้ำ
She came up this river as a child. She has never been back down it.|อาม่านั่งเรือขึ้นแม่น้ำนี้มาตอนเด็ก แล้วไม่เคยได้ล่องกลับไปอีก
Hear her three stories|ฟังเรื่องของอาม่าให้ครบสามเรื่อง
Be close to Ama|สนิทกับอาม่า
Hire a boat|เหมาเรือ
Ask Ama, 6,000 ฿, before noon|ชวนอาม่าก่อนเที่ยง 6,000 บาท
Where the river ends she stood up in the boat, and nobody told her to sit down.|ตรงที่แม่น้ำสุดทาง อาม่าลุกขึ้นยืนบนเรือ ไม่มีใครบอกให้นั่งลง
She said the sea was smaller than she remembered. Then she laughed.|อาม่าบอกว่าทะเลเล็กกว่าที่จำได้ แล้วก็หัวเราะ
My mother sold that boat to pay for this floor. She never looked at the river again.|แม่ของม่าขายเรือลำนั้นมาปูพื้นบ้านนี้ แล้วไม่เคยหันไปมองแม่น้ำอีกเลย
If I saw the river mouth once more, I would not even need to get off the boat.|ถ้าได้เห็นปากแม่น้ำอีกสักครั้ง ไม่ต้องลงจากเรือก็ได้
The power is out on the lane|ไฟดับทั้งซอย
No fan, no grinder. Forty minutes, they say. They always say forty minutes.|ไม่มีพัดลม เครื่องบดก็ใช้ไม่ได้ เขาว่าสี่สิบนาที เขาว่าสี่สิบนาทีทุกที
Grind by hand and stay open|บดมือแล้วขายต่อ
People stayed to watch you turn the handle.|คนยืนดูคุณหมุนที่บดกันเต็มร้าน
Close, and sit outside with Ama|ปิดร้าน ไปนั่งข้างนอกกับอาม่า
She told you which of the neighbours cheats at cards.|อาม่าเล่าให้ฟังว่าเพื่อนบ้านคนไหนโกงไพ่
Somchai needs 300 ฿ until Friday|สมชายขอยืม 300 บาทถึงวันศุกร์
He does not look at you when he asks.|ตอนเอ่ยปาก เขาไม่กล้าสบตา
Lend it|ให้ยืม
He said Friday. He said it twice.|เขาบอกว่าวันศุกร์ พูดซ้ำสองรอบ
Say you cannot|บอกว่าไม่สะดวก
He said of course, of course, and paid for his coffee.|เขาบอกไม่เป็นไรๆ แล้วก็จ่ายค่ากาแฟ
Ama’s knee is bad today|วันนี้อาม่าปวดเข่า
She says it is nothing. She is holding the rail with both hands.|อาม่าบอกไม่เป็นไร แต่จับราวบันไดไว้ทั้งสองมือ
Take her to the clinic, 450 ฿|พาไปคลินิก 450 บาท
Nothing broken. The doctor used to be her pupil’s pupil.|กระดูกไม่เป็นอะไร หมอยังเรียกอาม่าว่าอาม่าเลย
Warm oil and an hour of rest|นวดน้ำมันอุ่นๆ แล้วให้พัก
She fell asleep before you finished the second knee.|ยังนวดเข่าที่สองไม่เสร็จ อาม่าก็หลับไปแล้ว
A film crew wants the shop|กองถ่ายหนังขอใช้ร้าน
Two hours, 1,200 ฿, and your regulars will find the door shut.|สองชั่วโมง 1,200 บาท แต่ขาประจำจะมาเจอร้านปิด
Take the money|รับเงิน
In the film your counter is in another country.|ในหนัง ร้านของคุณอยู่อีกประเทศหนึ่ง
Send them next door|แนะนำให้ไปร้านข้างๆ
Boon now tells everyone he is an actor.|ตอนนี้บุญบอกทุกคนว่าตัวเองเป็นนักแสดง
A wallet under the front table|กระเป๋าสตางค์ใต้โต๊ะหน้าร้าน
900 ฿, a ferry ticket, a photograph of a dog.|เงิน 900 บาท ตั๋วเรือ แล้วก็รูปหมาหนึ่งใบ
Find the owner|ตามหาเจ้าของ
The dog is called Captain. You have met him now.|หมาชื่อกัปตัน ตอนนี้คุณได้เจอตัวจริงแล้ว
Keep the money|เก็บเงินไว้
Ama asked whose photograph that was. You said nobody’s.|อาม่าถามว่ารูปใคร คุณตอบว่าไม่มีใคร
An old school friend is on the phone|เพื่อนเก่าสมัยเรียนโทรมา
She is leaving for Osaka tonight, for good. There is a queue at the counter.|คืนนี้เขาจะย้ายไปโอซากาถาวร แต่หน้าร้านมีคนต่อคิวอยู่
Talk until she has to go|คุยจนกว่าเพื่อนต้องไป
You promised to visit. You both meant it.|คุณสัญญาว่าจะไปหา พูดจริงกันทั้งคู่
Tell her you will call back|บอกว่าเดี๋ยวโทรกลับ
You called back at ten. The phone was already off.|คุณโทรกลับตอนสี่ทุ่ม เครื่องปิดไปแล้ว
Fon wants to learn the counter|ฝนอยากหัดชงกาแฟ
She has steady hands and no money for rent.|มือนิ่งดี แต่ไม่มีเงินจ่ายค่าห้อง
Teach her for an hour|สอนหนึ่งชั่วโมง
You found out how much you know by saying it aloud.|พอได้พูดออกมา ถึงรู้ว่าตัวเองรู้เยอะแค่ไหน
Not this week|อาทิตย์นี้ยังไม่ว่าง
She nodded and wrote down the price of milk anyway.|ฝนพยักหน้า แต่ก็ยังจดราคานมไว้อยู่ดี
The shrine fair is tonight|คืนนี้มีงานศาลเจ้า
Lanterns, an opera on a truck, everyone you have ever met.|มีโคมไฟ มีงิ้วบนรถบรรทุก มีทุกคนที่คุณเคยรู้จัก
Carry a flask and sell coffee, 700 ฿|หิ้วกระติกไปขายกาแฟ ได้ 700 บาท
You sold out before the second act.|ขายหมดก่อนงิ้วจะขึ้นองก์สอง
Just go, with Ama|ไปเที่ยวกับอาม่าเฉยๆ
She sang along. You did not know she knew the words.|อาม่าร้องตามได้ คุณไม่เคยรู้เลยว่าอาม่าร้องเป็น
Not enough for that today|วันนี้ยังมีไม่พอ
Somchai pushed 300 ฿ under the door. It is not even Friday.|สมชายสอดเงิน 300 บาทไว้ใต้ประตู ยังไม่ถึงวันศุกร์เลย
Rent and power paid. A week of floor and light.|จ่ายค่าเช่ากับค่าไฟแล้ว อยู่ต่อได้อีกอาทิตย์
Not enough for the rent. The landlady will wait a week, and it will cost more.|เงินไม่พอค่าเช่า เจ้าของบ้านให้รออีกอาทิตย์ แต่ต้องจ่ายเพิ่ม
The delivery came: coffee for {0} cups.|ของมาส่งแล้ว กาแฟสำหรับ {0} แก้ว
She left a bowl of rice soup for you on the stairs.|อาม่าวางข้าวต้มไว้ให้ตรงบันไดหนึ่งชาม
You hear Ama downstairs, eating alone again.|ได้ยินเสียงอาม่ากินข้าวคนเดียวอยู่ข้างล่างอีกแล้ว
Night {0}|คืนที่ {0}
{0} cups. {1} ฿ came in.|ขายได้ {0} แก้ว เงินเข้า {1} บาท
You ate with Ama.|ได้กินข้าวกับอาม่า
Ama ate alone.|อาม่ากินข้าวคนเดียว
What does Kaew want?|แก้วอยากทำอะไร
Nobody has asked her for a while. Choose one thing to live toward.|ไม่มีใครถามแก้วมานานแล้ว เลือกมาหนึ่งอย่างที่อยากไปให้ถึง
Order coffee|สั่งเมล็ดกาแฟ
{0} cups left|เหลือ {0} แก้ว
{0} cups left, more tomorrow|เหลือ {0} แก้ว พรุ่งนี้มาเพิ่ม
Buy food from the cart|ซื้อกับข้าวจากรถเข็น
Dinner with Ama|กินข้าวเย็นกับอาม่า
Cook at the stove, eat after 16:00|ทำที่เตา กินได้หลัง 16:00
Day {0}|วันที่ {0}
Rent and power|ค่าเช่ากับค่าไฟ
Paid this morning|จ่ายแล้วเมื่อเช้า
Due tomorrow|ต้องจ่ายพรุ่งนี้
Due in {0} days|อีก {0} วันต้องจ่าย
Coffee left|กาแฟที่เหลือ
{0} cups|{0} แก้ว
{0} more tomorrow|พรุ่งนี้มาอีก {0} แก้ว
Food at home|กับข้าวในบ้าน
{0} plates|{0} จาน
Cheap|ถูก
Fair|กลางๆ
Dear|แพง
Your price for a cup|ราคาขายต่อแก้ว
What the world does to your prices|โลกทำอะไรกับราคาของคุณ
Coffee beans|เมล็ดกาแฟ
Milk|นม
Prawns|กุ้ง
Greens|ผัก
Cooking oil|น้ำมันพืช
Delivery|ค่าส่ง
Visitors in town|นักท่องเที่ยว
Translation pay|ค่าแปล
as usual|เท่าเดิม
See where|ดูว่าที่ไหน
People|ผู้คน
What Kaew can do|แก้วทำอะไรเป็นบ้าง
Coffee|ชงกาแฟ
Cooking|ทำกับข้าว
Languages|ภาษา
Known on the lane|คนในซอยรู้จัก
Rain. The edge of the storm has reached the lane.|ฝนมาแล้ว ปลายพายุมาถึงซอยนี้พอดี
Rain on the awning. The street empties.|ฝนตกใส่ผ้าใบหน้าร้าน ถนนโล่งทันที
Closed for now|ปิดร้านชั่วคราว
No coffee left. Buy a bag or order one.|กาแฟหมด ซื้อมาถุงหนึ่งหรือสั่งไว้ก่อน
Buy a bag at the corner, 20 cups|ซื้อกาแฟร้านหัวมุม ได้ 20 แก้ว
Be known on the lane first|ต้องให้คนในซอยรู้จักก่อน
It hisses like a boat. Ama touched it once and nodded.|เสียงดังฟู่เหมือนเรือ อาม่าแตะทีหนึ่งแล้วพยักหน้า
Play the song to the street|เล่นเพลงให้คนในซอยฟัง
The song is not finished|เพลงยังแต่งไม่เสร็จ
Wait until 16:00, when people are walking home|รอ 16:00 ตอนคนเดินกลับบ้าน
The fridge is empty|ตู้เย็นว่างเปล่า
Instant noodles from the corner|บะหมี่ซองจากร้านหัวมุม
You need two plates of food at home|ต้องมีกับข้าวในบ้านสองจาน
Cook dinner for two|ทำข้าวเย็นสองคน
Dinner is ready. She will want to be called.|ข้าวเย็นเสร็จแล้ว อาม่าคงรอให้เรียก
Order coffee for 20 cups, comes tomorrow|สั่งเมล็ดกาแฟ 20 แก้ว ส่งพรุ่งนี้
The internet is down|เน็ตล่มอยู่
Write a verse|แต่งเพลงหนึ่งท่อน
Practise more first|ซ้อมให้คล่องกว่านี้ก่อน
One verse a day is enough|วันละท่อนก็พอ
Nothing comes. Do something she enjoys first.|คิดไม่ออก ไปทำอะไรสนุกๆ ก่อน
A verse about the ferry that is always late.|ท่อนแรกเป็นเรื่องเรือข้ามฟากที่มาสายตลอด
A verse about rain, and who gives you an umbrella.|ท่อนนี้เรื่องฝน กับคนที่ยื่นร่มให้
A verse about a woman of eighty on the stairs.|ท่อนสุดท้ายเรื่องผู้หญิงวัยแปดสิบบนบันได
Buy food for the house, 4 plates|ซื้อกับข้าวเข้าบ้าน 4 จาน
She has told enough for today|วันนี้อาม่าเล่าพอแล้ว
Take the boat with her today|พาอาม่าลงเรือวันนี้
Hear her stories first|ฟังเรื่องของอาม่าก่อน
She is not ready to go with you|อาม่ายังไม่อยากไปด้วย
Too late in the day for the boat|สายเกินไปสำหรับลงเรือแล้ว
Good rice. Sit, sit. You are always standing.|ข้าวอร่อย นั่งๆ เห็นยืนทั้งวัน
Less salt than yesterday. I noticed.|วันนี้เค็มน้อยกว่าเมื่อวาน ม่ารู้นะ
Your grandfather burned everything he cooked. I ate it for forty years.|อากงทำอะไรก็ไหม้หมด ม่าก็กินมาสี่สิบปี
That was the last of the coffee|กาแฟแก้วสุดท้ายแล้ว
Today|วันนี้
Back in the same house. The clock waited for you.|กลับมาบ้านหลังเดิม นาฬิกาหยุดรอคุณอยู่
Day {0}. {1} cups of coffee since the first morning.|วันที่ {0} ขายกาแฟไปแล้ว {1} แก้วตั้งแต่เช้าวันแรก
Go back down, day {0}|กลับลงไป วันที่ {0}
Start a new life|เริ่มชีวิตใหม่
Erase day {0}? Press again|ลบวันที่ {0} ทิ้งไหม กดอีกครั้ง
Notebook|สมุดบันทึก
Close|ปิด'''
rows=[l.split('|') for l in L.split('\n')]
assert all(len(r)==2 for r in rows),[r for r in rows if len(r)!=2]
p='src/head.html';s=open(p,encoding='utf-8').read();a='["Beam","บีม"]';assert s.count(a)==1
s=s.replace(a,a+',\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows));open(p,'w',encoding='utf-8',newline='\n').write(s);print(len(rows))
def sub(p,L):
    s=open(p,encoding='utf-8').read()
    for a,b in L:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8',newline='\n').write(s)
sub('src/w.js',[("G.momAt=560+r()*420;resetPeople()}","G.momAt=560+r()*420;G.mdone=0}"),
("function morning(){headline()","function morning(){G.mdone=1;headline()"),
("setTimeout(()=>{newDay(late);save.call(0,G.min);","setTimeout(()=>{newDay(late);resetPeople();save();"),
("'d0',...","'d0','storyDay','verseDay','lastEv','came','hadDinner','mdone','late',..."),
("G.best>=30&&G.mach","G.today>=30&&G.mach"),
("The doctor used to be her pupil’s pupil.","The doctor calls her Ama too.")])
sub('src/head.html',[("The doctor used to be her pupil’s pupil.","The doctor calls her Ama too.")])
sub('src/g.js',[("const b=G.back;G.back=0;if(b){","const b=G.back&&(G.day===1||G.mdone);G.back=0;if(b){")])
sub('src/m.js',[("if(G.mode!=='live')amaTick()","if(G.mode==='dive'||G.mode==='globe')amaTick()")])
