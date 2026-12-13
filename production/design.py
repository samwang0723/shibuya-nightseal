"""Rebuild with Python, ReportLab and a path to the full Iansui font."""
import sys
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab import rl_config
rl_config.useA85 = 0
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics

P=Path(__file__).resolve().parent
font=TTFont('Iansui',sys.argv[1])
pdfmetrics.registerFont(font)
W,H=1200,675
c=Canvas(str(P/'nightseal-design.pdf'),pagesize=(W,H),pageCompression=1)
c.setTitle('夜行｜澀谷封魔錄    結印與停電車廂')
c.setAuthor('夜行｜澀谷封魔錄')
base='https://samwang0723.github.io/shibuya-nightseal/'
src='https://github.com/samwang0723/shibuya-nightseal/blob/main/production/'
ivory='#eee9da';gold='#e9be82';muted='#a8bec2';red='#d75844';bg='#091117'
missing=set()
def rect(x,y,w,h,col):
    c.setFillColor(HexColor(col));c.rect(x,y,w,h,fill=1,stroke=0)
def label(x,y,s,size,col=ivory,end=False):
    missing.update(k for k in s if ord(k) not in font.face.charWidths)
    c.setFont('Iansui',size);c.setFillColor(HexColor(col))
    width=pdfmetrics.stringWidth(s,'Iansui',size)
    assert (x-width if end else x)>=0 and (x if end else x+width)<=W, s
    (c.drawRightString if end else c.drawString)(x,y,s)
    return width
def link(x,y,s,url,size=17,col=gold):
    w=label(x,y,s,size,col)
    rect(x,y-6,w,.7,col);c.linkURL(url,(x,y-8,x+w,y+size),relative=0)
def para(x,y,s,size,width,lead,col=ivory):
    line=''
    for k in s:
        if pdfmetrics.stringWidth(line+k,'Iansui',size)>width and k not in '」。，！？」、':
            label(x,y,line,size,col);y-=lead;line=''
        line+=k
    label(x,y,line,size,col);return y-lead
def image(key,x,y,w,h):
    kind='proof' if key.endswith('4k') else 'concepts'
    path=kind+'/'+key+'.jpg'
    c.drawImage(str(P/path),x,y,w,h,preserveAspectRatio=True,anchor='c')
    c.linkURL(src+path,(x,y,x+w,y+h))
def new(name,sub):
    n=c.getPageNumber()
    title='p'+str(n)
    c.bookmarkPage(title);c.addOutlineEntry(name,title,0)
    rect(0,0,W,H,bg);rect(39,625,7,15,red)
    label(57,626,'夜行　／　澀谷封魔錄',16)
    label(1160,626,sub,16,muted,True)
    rect(39,605,1121,.7,'#38494e')
    label(1160,29,str(n).zfill(2),16,gold,True)
def end():c.showPage()
def plate(key,title,sub,note,act,idx):
    proof=key.endswith('4k')
    new(title,sub)
    label(39,525,idx,17,gold)
    label(38,460,title,38 if len(title)<7 else 31)
    rect(39,430,43,2,red)
    y=para(40,383,note,19,226,31)
    y=para(40,y-23,act,17.5,226,28,muted)
    assert y>=34,(key,y)
    image(key,287,89,873,491)
    label(39,30,'引擎實機　／　3840 × 2160' if proof else '概念稿　／　1672 × 941',15,muted)
    label(287,30,'點圖查看完整畫面' if proof else '構圖與表演參考　　正式美術須以原生 4K 重製',15,muted)
    end()

new('結印與停電車廂','第一至三章實機　　第二章分鏡提案　　全篇美術研究')
label(38,510,'認得這雙手',62)
label(40,457,'袖口折了兩折。',26,gold)
label(40,410,'他終於認出錄影裡的人。',23)
para(40,325,'從第一章開始，玩家每一次結印都看見同一雙手。直到第七章，他才發現自己連反摺袖口的習慣，都跟師父一模一樣。',19,285,32,muted)
link(41,107,'進入第一章',base+'?v=11',19)
image('hero4k',345,115,815,459)
label(345,78,'第一人稱待機　　3840 × 2160　　引擎畫面',16,muted)
label(40,29,'角色與場景篇含後續劇情',15,muted)
end()
new('連戲對照','第一章　／　雙手與服裝')
label(39,544,'從設定畫到第一人稱',36)
image('hero',40,198,543,306);image('hero4k',616,198,543,306)
label(40,162,'男主設定畫　　1672 × 941',19,gold)
label(616,162,'實機模型　　3840 × 2160',19,gold)
para(40,117,'黑青外套翻出較淺的內襯。黑布一路包到掌根，中間壓一圈窄黃銅。手背的墨印留出分岔的筆鋒。',18,530,29)
para(616,117,'左右手保留相同記號。食指、中指纏紅線，線圈跟著指節彎曲。右手改握符紙時也沿用同款護腕。',18,530,29)
end()
new('六張手型原畫','第一章　／　原畫與模型')
label(39,545,'結印的六個手型',38)
label(1160,549,'每張原畫各自對應一組立體網格',18,muted,True)
for i,(key,title) in enumerate([('seal','左手劍指'),('right','右手劍指'),('clasp','夾符'),('release','放符'),('cupL','左手聚火'),('cupR','右手聚火')]):
    x=40+i*188
    rect(x,147,178,354,'#132129')
    c.drawImage(str(P.parent/'art-src'/'mudra'/(key+'.png')),x,147,178,354,mask='auto',preserveAspectRatio=True,anchor='s')
    c.linkURL(src.replace('/production/','/art-src/mudra/')+key+'.png',(x,147,x+178,501))
    label(x,109,title,20,gold)
    label(x,79,'911 × 1727' if i==0 else '887 × 1774',16,muted)
label(40,30,'點圖看各手型原稿　　六張原畫以實際尺寸排入 4096 × 2732 圖集，未放大。',16,muted)
end()
new('答題時的視野','第一章　／　手機橫向檢查')
label(40,537,'答題時的視野',36)
c.drawImage(str(P/'proof'/'phone-ja.jpg'),40,53,1120,465,preserveAspectRatio=True,anchor='c')
label(40,29,'日語介面　　888 × 378 橫向視窗　　3 倍像素密度模擬',16,muted)
end()
for item in [
('paper4k','鎮魂符','右手捏住符紙下角。左手併攏兩指，壓住符心偏左的筆畫，紙隨指動。','金光從紙面透出。近看握符的拇指和食指，手背墨印留在原位。','一式'),
('release4k','放符','符紙離手。右手五指張開，掌背朝向玩家，隨後手臂下沉，再抬起下一張符。','手上的墨印在放手以後仍清楚可見。九張飛符只取紙面的圖樣。','一式　／　出手'),
('bolt4k','天雷','雙五雷指。雙手握攏，食指彎成鉤，拇指相向橫扣。雷光從兩拳間爆開。','兩手分開時，指節跟著鬆開。藍光掠過時，袖口仍比護腕淺一階。','二式'),
('fire4k','業火','尾火虎。兩手同時翻向掌心，中指朝上相抵，食指向外拱起。火種在指間聚攏。','這一式最容易看見前臂。紅線要貼著指節，腕上的薄金屬環隨手臂一起轉。','三式')]:
    key,title,note,act,idx=item
    plate(key,title,'第一章　／　結印動作',note,act,idx)
plate('stairs4k','通往地下','第一章　／　店內','兩排貨架的燈還亮著。穿過狹長的走道，避難所的指標指向地下。','燈箱與字面分開照明。樓梯的箭頭與樓層標記位在貨架上方。','逃生　／　綠之商店')
plate('partition4k','門邊','第一章　／　列車','從商店一路走到月台。門闔上後，兩旁的綠絨座椅空無一人。','隔板在側門處收邊，握把沿著弧面向上接到吊環橫桿。','登車　／　座椅與車門')
plate('torch4k','手機照明','第二章　／　即時場景','煞車聲停了。車廂斷電，紅燈亮起。兩下輕敲之後，他才拿出手機。','光束從腳邊掃向前方的門。拖曳畫面，看看座椅與窗戶之間還有什麼。','開場　／　停電車廂')
plate('encounter4k','一號車','第二章　／　即時場景','一個穿紅色外套的人蹲在弟弟身旁。燈光掃過她的背，肩膀還在動。','從第三節車廂出發，通過兩道隔門。進入一號車，玩家仍然能控制光束。','探索　／　最後一扇門')
plate('rush4k','她看見你了','第二章　／　即時場景','她先轉頭，再扭過身來。男主還來不及收起手機，她的臉已經逼近鏡頭。','腳步退了兩下，手電筒的光落向地面。等雙手舉起，才開始第一題。','遭遇　／　反撲')
plate('guard4k','十道封印','第二章　／　即時場景','她停在兩排座椅中間。隔著幾步的距離，你能聽見她吸氣的聲音。','用數字鍵輸入答案。每題二十秒，每次答對便有一次結印。','迎戰　／　起手')
plate('yuta4k','不出聲的回答','第二章　／　一號車','紗月說，那是三年前過世的母親。男主看向優太。','「聽得見的話，就用手指敲兩下。」','優太　／　靜止')
plate('tap4k','第二下','第二章　／　一號車','食指抬起，落下。隔了一拍，優太又敲了一下。','男主認得這個暗號。他和澪也曾經這樣回答對方。','優太　／　回應')
plate('rest4k','姊弟倆','第二章　／　表參道','車門打開。小田確認兩人都有呼吸，讓他們先坐下。','「沒事了。先在這裡休息一下。」他蹲下身，與優太平視。','小田　／　月台')
plate('oda4k','你呢？','第二章　／　表參道','小田起身，望向男主。','「有沒有受傷？」這是今晚第一次有人問他這句話。','搭檔　／　第一次對視')
plate('keyaki4k','走出車站','第三章　／　表參道','跟著小田走過改札口。快到樓梯頂端時，雨聲又回來了。','樹後的警燈還亮著。路上有三個人，正朝你們走來。','小田　／　帶路')
plate('patrol4k','沒人回應','第三章　／　表參道','巡邏車的燈還亮著，駕駛座卻空了。','小田按住肩上的無線電。只聽見雨落在車頂的聲音。','表參道　／　街景')
plate('exhausted4k','喘息','第三章　／　表參道','小田跌坐在濕透的人行道上。「等我一下……我的腿動不了了。」','呼吸逐漸平復。他站起身來。「沒事了。走吧。」','小田　／　極限')
plate('glass','停電車廂','第二章　／　核心鏡頭','紅衣女子的肩膀還在起伏。她背對玩家，車窗裡的那雙眼睛卻已看向你。','讓倒影先動十二格。半秒之後，本人才回頭。先留一口吸氣聲，再讓她撲來。','鏡頭提案　／　24 格')
plate('metro','燈滅以後','第二章　／　空間與光','煞車。吊環擺盪。電流聲斷了，左邊傳來兩聲輕敲。等手機燈亮起，才看見通往前車的門。','這組分鏡只看景別與光線。手機入胸袋後，兩手都須沿用第一章的袖口、墨印和紅線。','車廂分鏡　／　四鏡')
new('把光照進前車','第二章　／　互動節拍')
label(38,533,'把光照進前車',42)
link(883,541,'進入停電車廂',base+'?v=11&chapter=2',19)
for i,(a,b,d) in enumerate([
('01','斷電','列車停穩。斷電，紅燈亮起。男主舉起手機照向前方，玩家接手控制光束。'),
('02','推門','穿過兩道車廂門。走到一號車時，手電筒照見一個紅色背影，伏在倒地乘客身旁。'),
('03','回頭','她扭頭、起身撲向鏡頭。男主退開，收起手機，舉起雙手。'),
('04','結印','依次輸入十道乘法題的答案，每題二十秒。答對一題，施放一次選定的法術。'),
('05','受擊','答錯或逾時扣二十五點生命。受擊後重答原題，死亡後從最後一道門前重試。'),
('06','求救','第十道封印落下。她終於說出那句話。「救救我弟弟。」車燈亮起，廣播恢復。')]):
    y=465-i*66
    rect(40,y+29,1120,.55,'#38494e')
    label(40,y-9,a,19,gold);label(108,y-9,b,23)
    label(223,y-8,d,18,ivory)
label(40,31,'第一章的題數獨立保留。紅衣女子固定十題。下一站，表參道。',16,muted)
end()
for chapter,title,part in [('02','別回話。',0),('02','敲兩下。',1),('03','這邊！',0)]:
    lines=[row for row in (P/chapter/'README.md').read_text().splitlines() if row.startswith('| [') and '.mp3)' in row]
    assert len(lines)==(14 if chapter=='02' else 4)
    new('日語試音　'+title,('第二章' if chapter=='02' else '第三章開場')+'　／　聲音設計')
    label(38,537,title,42)
    label(276,540,'點左欄角色名試聽日文台詞。右欄為繁體中文字幕。',18,muted)
    for i,row in enumerate(lines[part*7:part*7+7]):
        _,a,j,z,_=row.split('|');k=a.split('/')[-1].split(')')[0]
        y=463-59*i;rect(41,y+31,1119,.53,'#38494e')
        link(40,y,a.split('[')[1].split(']')[0],base+'voice/'+k+'?v=11',18)
        label(220,y,j.strip(),19);label(779,y,z.strip(),17.5,muted)
    if chapter=='03':link(40,136,'從表參道月台出發',base+'?v=11&chapter=3',20)
    label(40,30,'日語合成試音　／　Kokoro-82M',16,muted)
    end()
cast=[
('hero','無名男子','他的衣袖折得很整齊，只有指節的紅線是歪的。那是他留給澪的地方。','雨中聽聲、咬緊牙關、合掌結印。第一次聽到女孩出題，他先抬右手，沒有回頭。','第一章　／　澀谷'),
('mio','澪','黃色雨衣，紅書包。十二年前，她常拉過少年的手，用指尖在他掌心出題。','先看一眼他的手，再偷偷笑。兩下輕敲代表「我在」。她一直用手語。','第一章　／　十二年前'),
('red','紅衣女子','暗紅外套和月牙髮夾是她留給玩家的兩個記號。黑紋從下顎慢慢爬向眼角。','從緊繃的肩胛，到驚恐地看著自己的手。第七章再見她時，她正在替傷者撐傘。','第二章　／　前車'),
('oda','小田','他總是第一個回應無線電的人。三年前，他漏接了搭檔最後一次呼叫。','抬手攔人、側耳聽、露出短促的笑。認出搭檔的聲音後，把一邊袖口往下拉。','第三章　／　表參道'),
('kai','覺光','前來東照宮協助的鄰寺住持。隨身帶著一冊缺頁的舊經本，裡頭夾著澪的照片。','開口前先把照片遞給小田。男主認出照片時，他才抬眼。','第五章　／　上野'),
('mudo','無道','他把自己藏進一排響個不停的床頭電話裡。接起任何一支，都能聽見他。','頸側先繃緊，嘴角才慢慢揚起。等小田決定不接電話，那點笑意才消失。','第六章　／　東都綜合病院'),
('master','師父','男主的袖子是跟他學的。監視器拍不到臉，卻拍下那雙手把袖口折了兩折。','喊「澪」之前先吞一口氣。最後他按住鈴舌，等著一個不會說話的孩子回敲。','第八章　／　比叡山'),
('tama','玉藻前','她能從記憶裡偷走一句話，卻學不會澪如何回應父親的手勢。','先露出人的側臉，再用九尾逐一遮住山脊。讓遠處的鳥居顯出真身的尺度。','第十章　／　影參道'),
('rai','建御雷神','手掌貼地，最後一筆連上陣心。雲裡先亮起一截斷裂的銅環，雷神才越過山脊。','銅環呼應男主的護腕。雷光照過掌紋再劈向遠處。前景的手部以第一章實機為準。','第十章　／　召雷')]
for key,title,note,act,idx in cast:plate(key,title,'人物與神形　／　造型研究',note,act,idx)
for key,title,note,act,idx in [
('city','雨中的東京','澀谷的窄街、表參道站口的石燈籠、暖色櫥窗，最後拉開到六本木的斑馬線。','前兩場把視線壓在街面。到六本木才讓東京鐵塔完整入鏡，成為撤離車隊的方向。','第一至四章'),
('hospital','電話響了','從直升機望見一整片熄燈的街區。進入東都綜合病院，只剩床頭電話還亮著。','戰後，找到同一件紅外套。這一次，她把傘偏向傷者，讓自己的肩頭淋雨。','第四、六、七章'),
('mount','金門與鳥居','上野的金色是暫時的安全。山上石階變成冷綠，洞窟裡只有一道光照見召雷陣。','千本鳥居給出穩定的節奏。最遠一盞燈先熄滅，把視線帶進虛構的影參道。','第五、八至十章')]:
    plate(key,title,'場景　／　取景與色彩研究',note,act,idx)
c.save()
print('Font coverage gaps',sorted(missing))
