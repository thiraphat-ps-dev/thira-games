'use strict';
/* In Case of Small Talk: every word, English and Thai side by side. A third item files a line under the mistake it belongs to. */
const TEXT = [
["In Case of Small Talk","In Case of Small Talk"],
["All games","เกมทั้งหมด"],["Sound","เสียง"],["Music","เพลง"],["All cards","ทุกข้อ"],["Start","เริ่ม"],["Again","ลองใหม่"],["Next card","ข้อต่อไป"],
["Safety instructions for being near other people. Please read them carefully. You will need them today.","คู่มือความปลอดภัยเมื่อต้องอยู่ใกล้คนอื่น โปรดอ่านให้ละเอียด วันนี้ได้ใช้แน่"],
["Everything at once","มาพร้อมกันหมด"],["Best: {0}","สถิติ {0}"],["Start with card {0}","เริ่มที่ข้อ {0}"],
["Three mistakes in total. It does not get easier, and neither do people.","พลาดได้รวมสามครั้ง ยิ่งเล่นยิ่งยาก คนเราก็เหมือนกัน"],
["You got through {0}.","รอดมาได้ {0} เหตุการณ์"],
["Tap","แตะ"],["Tap left or right","แตะซ้ายหรือขวา"],["Hold","กดค้าง"],["Hold left or right","กดค้างซ้ายหรือขวา"],["Pick one","เลือกหนึ่งอย่าง"],
["Eye contact","สบตา"],["Somebody is coming. Tap to nod when they step on the green. Not before.","มีคนเดินมา แตะเพื่อพยักหน้าตอนเขาเหยียบแถบเขียว อย่ารีบก่อน"],
["The doorway dance","หลบไปทางเดียวกัน"],["They lean, then they step. Tap the other side.","เขาเอียงตัวแล้วก้าว ให้แตะอีกฝั่ง"],
["The held door","มีคนเปิดประตูรอ"],["They are holding it. You are far away. Hold to hurry, let go to slow down. Stay in the green.","เขาเปิดค้างไว้ให้ แต่คุณยังอยู่ไกลมาก กดค้างเพื่อเร่ง ปล่อยเพื่อผ่อน อยู่ในช่วงเขียวไว้"],
["Hand, fist or palm","จับมือ ชนหมัด หรือแปะมือ"],["Give back the same greeting. They may change their mind.","ทักกลับให้ตรงกัน เขาอาจเปลี่ยนใจกลางทาง"],
["You too","เช่นกันค่ะ/ครับ"],["Pick the answer a normal person would give.","เลือกคำตอบแบบคนปกติเขาตอบกัน"],
["The joke you missed","มุกที่ฟังไม่ทัน"],["Hold to laugh when they laugh. Let go before you are the last one.","กดค้างเพื่อหัวเราะตามคนอื่น ปล่อยก่อนจะเหลือคุณหัวเราะอยู่คนเดียว"],
["The wave","มีคนโบกมือ"],["Tap to wave back. Check first that it is for you.","แตะเพื่อโบกกลับ ดูให้แน่ก่อนว่าเขาโบกให้คุณ"],
["The quiet lift","ลิฟต์เงียบ"],["Your stomach wants to speak. Hold to let it, but only under another noise.","ท้องอยากพูด กดค้างให้มันร้อง แต่ต้องตอนมีเสียงอื่นกลบเท่านั้น"],
["The wrong way","เดินผิดทาง"],["You must turn around. Hold to walk back. Let go when anyone looks.","ต้องหันหลังกลับ กดค้างเพื่อเดินกลับ ปล่อยเมื่อมีคนมอง"],
["Happy birthday to you","แฮปปี้เบิร์ธเดย์"],["Hold the left or right side to keep your face in the middle until the song ends.","กดค้างซ้ายหรือขวา คุมสีหน้าให้อยู่กลางๆ จนเพลงจบ"],
["Thanks!","ขอบคุณ!"],["You too!","เช่นกัน!"],
["Handshake","จับมือ"],["Fist","ชนหมัด"],["High five","แปะมือ"],["Wai","ไหว้"],
["Survived","รอดแล้ว"],["Evacuated","อพยพแล้ว"],
["Nobody noticed a thing. That is the highest praise there is.","ไม่มีใครสังเกตเลย นี่แหละคำชมสูงสุด"],["They will remember it at night, but so will you.","เขาจะนึกถึงมันก่อนนอน คุณก็ด้วย"],["You got out. That counts.","ออกมาได้ ก็ถือว่ารอด"],
["Leave by the nearest exit. Leave your dignity behind.","ออกทางออกที่ใกล้ที่สุด ทิ้งศักดิ์ศรีไว้ข้างหลัง"],["Shoes off, arms crossed, new town, new name.","ถอดรองเท้า กอดอก ย้ายเมือง เปลี่ยนชื่อ"],["Do not look back. They are looking.","อย่าหันกลับไป เขามองอยู่"],
["All ten cards passed. You are now cleared to be near people.","ผ่านครบสิบข้อ คุณได้รับอนุญาตให้อยู่ใกล้คนแล้ว"],
/* mistakes */
["Too early. Now you must smile for nine metres.","เร็วไป ทีนี้ต้องยิ้มค้างไปอีกเก้าเมตร","eyes"],["You nodded at somebody who was still a dot.","พยักหน้าให้คนที่ยังเป็นแค่จุด","eyes"],["That was a stare.","แบบนั้นเขาเรียกจ้อง","eyes"],
["Too late. You greeted a wall.","ช้าไป ทักกำแพงเลย","eyeslate"],["They nodded. You were reading the weather.","เขาพยักหน้าให้ แต่คุณกำลังอ่านพยากรณ์อากาศ","eyeslate"],
["Sorry. Sorry. No, you go. Sorry.","ขอโทษ ขอโทษ เชิญก่อน ขอโทษ","dance"],["You are now dancing with a stranger.","ตอนนี้คุณกำลังเต้นรำกับคนแปลกหน้า","dance"],["Same side again. This is a relationship.","ทางเดียวกันอีกแล้ว คบกันเลยไหม","dance"],
["You stood still. They walked into you politely.","คุณยืนนิ่ง เขาเลยเดินชนอย่างสุภาพ","freeze"],["Not moving is also a decision.","ไม่ขยับก็นับเป็นการตัดสินใจ","freeze"],
["That is running. Now they think it is an emergency.","แบบนั้นเรียกวิ่ง เขานึกว่าไฟไหม้","run"],["Too keen. It is only a door.","กระตือรือร้นไป แค่ประตูเอง","run"],
["Their arm is shaking. Do the little jog.","แขนเขาสั่นแล้ว วิ่งเหยาะๆ หน่อย","slow"],["You strolled. They have a family.","เดินทอดน่องเชียว เขามีครอบครัวรออยู่","slow"],
["You have shaken a fist.","คุณเพิ่งจับมือกับหมัด","greet"],["Nobody knows what that was.","ไม่มีใครรู้ว่าเมื่อกี้คืออะไร","greet"],["Hold it there. Now let go. Slowly.","ค้างไว้ แล้วค่อยๆ ปล่อย ช้าๆ","greet"],
["You left them hanging.","ปล่อยเขาค้างกลางอากาศ","hang"],["The hand is still there. It will always be there.","มือนั้นยังอยู่ตรงนั้น และจะอยู่ตลอดไป","hang"],
["You too? No. Not them too.","เช่นกัน? ไม่นะ เขาไม่ได้เป็นด้วย","youtoo"],["You will think about this in the shower for years.","คุณจะนึกถึงเรื่องนี้ตอนอาบน้ำไปอีกหลายปี","youtoo"],
["Thanks? They wanted it back.","ขอบคุณ? เขารอให้ตอบกลับ","thanks"],["That was half an answer.","ตอบมาแค่ครึ่งเดียว","thanks"],
["Silence is an answer. A bad one.","ความเงียบก็เป็นคำตอบ แต่เป็นคำตอบที่แย่","mute"],["They are still waiting.","เขายังรออยู่","mute"],
["Only you. Laughing. In a meeting.","หัวเราะอยู่คนเดียว กลางห้องประชุม","alone"],["Now explain the joke.","ไหนลองอธิบายมุกสิ","alone"],
["You did not laugh. He noticed.","คุณไม่ขำ หัวหน้าเห็นด้วย","nolaugh"],["Everyone laughed. You took notes.","ทุกคนหัวเราะ คุณจดบันทึก","nolaugh"],
["That was for somebody else.","เขาโบกให้คนอื่น","wave"],["Turn it into a scratch. Good. Nobody believes it.","เปลี่ยนเป็นเกาหัว ดีมาก ไม่มีใครเชื่อ","wave"],
["It was for you. It was your aunt.","เขาโบกให้คุณ นั่นป้าคุณเอง","rude"],["They put the hand down very slowly.","เขาค่อยๆ เอามือลง ช้ามาก","rude"],
["Everyone heard it. It had two syllables.","ได้ยินกันทั้งลิฟต์ มีสองพยางค์ด้วย","growl"],["Six more floors to go.","เหลืออีกหกชั้น","growl"],
["You held it too long. It has become a whale.","อั้นนานไป กลายเป็นเสียงวาฬ","burst"],["It spoke for itself.","มันพูดเองเลย","burst"],
["They saw you turn. Point at something.","เขาเห็นคุณหันกลับ ชี้อะไรสักอย่างเร็ว","caught"],["Check your phone. Harder.","ก้มดูมือถือ ตั้งใจดูอีก","caught"],
["Too much face.","สีหน้าเยอะไป","manic"],["Stop showing the teeth.","หุบฟันก่อน","manic"],
["You look as if they are reading a will.","ทำหน้าเหมือนฟังพินัยกรรม","blank"],["It is a party. Tell your face.","นี่งานเลี้ยง บอกหน้าคุณด้วย","blank"],
/* things people say */
["Enjoy your meal!","ทานให้อร่อยนะคะ!"],["Have a nice day!","ขอให้เป็นวันที่ดีนะ!"],["Happy birthday!","สุขสันต์วันเกิด!"],["Have a good flight!","เดินทางโดยสวัสดิภาพนะคะ!"],["Happy New Year!","สวัสดีปีใหม่!"],["Get well soon!","หายไวๆ นะ!"],["Nice to meet you!","ยินดีที่ได้รู้จัก!"],["Good luck with the operation!","ขอให้ผ่าตัดราบรื่นนะ!"],["I love your shoes!","รองเท้าสวยจัง!"],["Have a good weekend!","สุดสัปดาห์ให้สนุกนะ!"],["Sorry for your loss.","เสียใจด้วยนะ"],["Enjoy the film!","ดูหนังให้สนุกนะคะ!"],["Congratulations on the baby!","ยินดีด้วยที่ได้ลูก!"],["I missed you!","คิดถึงจัง!"],["Merry Christmas!","สุขสันต์วันคริสต์มาส!"],["You have something in your teeth.","มีอะไรติดฟันน่ะ"],
];
Lang(TEXT.map(([a, b]) => [a, b]));
const OOPS = {}; for (const [en, , k] of TEXT) if (k) (OOPS[k] = OOPS[k] || []).push(en);
/* 0 = thanks, 1 = you too */
const PROMPTS = [['Enjoy your meal!', 0, 'waiter'], ['Have a nice day!', 1], ['Happy birthday!', 0], ['Have a good flight!', 0, 'pilot'], ['Happy New Year!', 1], ['Get well soon!', 0], ['Nice to meet you!', 1], ['Good luck with the operation!', 0], ['I love your shoes!', 0], ['Have a good weekend!', 1], ['Sorry for your loss.', 0], ['Enjoy the film!', 0, 'waiter'], ['Congratulations on the baby!', 0], ['I missed you!', 1], ['Merry Christmas!', 1], ['You have something in your teeth.', 0]];
