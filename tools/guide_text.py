"""Text of the usage guides, one dict per language. Used by tools/build_guides.py."""

K_UNDO = '<kbd>Ctrl</kbd> + <kbd>Z</kbd>'
K_REDO = '<kbd>Ctrl</kbd> + <kbd>Y</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd>'
K_CP = '<kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>Ctrl</kbd> + <kbd>V</kbd>'
K_SPACE = '<kbd>Space</kbd>'
K_R = '<kbd>R</kbd>'
K_UPDN = '<kbd>↑</kbd> / <kbd>↓</kbd>'
K_ESC = '<kbd>Esc</kbd>'

T = {}

T['en'] = dict(
    skip='Skip to content',
    cap_qs='Draw one stroke and spinning circles redraw it. Fewer circles make the shape rounder.',
    cap_img='Outlines found in an image, traced by epicycles (the built-in Fourier portrait).',
    cap_text='The text “Fourier ♥” turned into outlines.',
    cap_fx='Mirror + Rainbow + Sparkle.',
    cap_conv='Grow from 1 circle: the more circles, the closer to the original cat.',
    cap_video='The sample video redrawn frame by frame. Changing the number of circles while it plays.',
    cap_3d='A knot drawn by 3D Fourier series. The circles become ellipses in space.',
    cap_lab='Image lab: lowering the JPEG quality, then keeping only the strongest frequencies of the whole image.',
    title='FouriTre Guide | Draw with Fourier transforms and epicycles — images, video and 3D',
    description='FouriTre is a free web app that redraws your drawings, images, text, videos and 3D models with chains of spinning circles (epicycles) using the Fourier transform. This guide covers every feature, the hands-on labs about JPEG and MP3 compression, and how the discrete Fourier transform (DFT) works.',
    ogtitle='FouriTre Guide | Fourier transform epicycle drawing',
    ogdesc='How to use FouriTre, the free web app that redraws your lines, videos and 3D models with spinning circles, and how the Fourier transform behind it works.',
    ld_headline='FouriTre Guide', ld_crumb='Guide',
    ld_about=['Fourier transform', 'Discrete Fourier transform', 'Epicycle', 'JPEG', 'Wavelet'],
    nav_start='Quick start', nav_labs='Labs', nav_math='How it works', nav_open='Open the app',
    eyebrow='How to use FouriTre',
    h1='Redraw anything<br>with spinning circles.',
    lead='<b>FouriTre</b> applies the <b>Fourier transform</b> to your drawings, images, text, <b>videos</b> and <b>3D models</b>, then redraws them with a chain of spinning circles (<b>epicycles</b>). This guide explains every feature and the math behind it.',
    cta='Start drawing →',
    badges=['Free', 'No sign-up or install', 'PC / phone / tablet', '5 languages'],
    hero_alt='FouriTre redrawing the outlines of the Fourier portrait with colorful epicycles',
    toc_title='Contents',
    toc=['What is FouriTre?', 'Get started in 3 steps', 'Simple and Detailed', 'Six input modes', 'Video', '3D models', 'Circle settings', 'Effects', 'Editing', 'Saving and exporting', 'Labs', 'On phones and tablets', 'How the Fourier transform works', 'FAQ'],
    what_h='What is FouriTre?',
    what=[
        'Any closed curve can be seen as the path traced by the tip of a chain of circles spinning at different speeds. That is the idea behind the <b>Fourier series</b>, and FouriTre is a visual tool that lets you see and play with it.',
        'Draw a stroke on the canvas and the <b>discrete Fourier transform (DFT)</b> breaks it into frequency components. Each component becomes a circle; chained from largest to smallest, the last tip redraws your line. With few circles the shape is round and blurry; add more and the detail comes back, all in real time.',
        'It works for videos and 3D models too, and the <b>Labs</b> let you try how the same idea powers JPEG and MP3 compression. Use it as a teaching aid for the Fourier transform or just to make fun animations.',
    ],
    qs_h='Get started in 3 steps',
    qs_steps=[
        ('Open the app', 'Open <a href="/?lang=en">fouritre.vercel.app</a> in your browser. It starts in “Draw” mode.'),
        ('Draw one stroke', 'Drag with the mouse or your finger, then let go. Spinning circles appear and redraw your line.'),
        ('Change the number of circles', 'Move the “Circles” slider in the panel (on phones, tap the settings button at the top right). When you like it, save it with “Export”.'),
    ],
    qs_note='Tip: don’t want to draw? Pick a heart or star in “Examples”, or press “Random” at the bottom of the screen.',
    ui_h='Simple and Detailed',
    ui=[
        'There are two views, switched at the top left. <b>Simple</b> shows only what you need: what to draw, the number of circles, the drawing time and three effects. It is the default, so you can start without reading anything.',
        '<b>Detailed</b> shows every setting: stabilizer and smoothing, edge threshold, colors and background, extra effects, move / copy / delete tools, saving projects, and the fine settings for video and 3D. Your choice is remembered next time.',
    ],
    modes_h='Six input modes', modes_intro='Choose what to turn into epicycles under “What to draw?”.',
    modes_cards=[
        ('Draw', 'Draw freely with the mouse or a finger. In Detailed view, “Stabilizer” reduces shaky lines and “Smoothing” rounds off the finished stroke.'),
        ('Image', 'Load a photo or illustration; its outlines are detected automatically and turned into lines. Try the built-in Fourier portrait. In Detailed view you can set the edge threshold and the number of lines.'),
        ('Text', 'Trace the outline of text or emoji. Multiple lines work, and you can load your own font file (TTF / OTF / WOFF).'),
        ('Examples', 'Star, heart, infinity, π, butterfly, square wave, cat, spiral, DNA and the Fourier portrait, one tap away.'),
        ('Video', 'Each frame of a video is outlined and redrawn by circles, like a flip book. Eight samples with music and live camera input are included.'),
        ('3D', 'Load a 3D model (OBJ, STL, GLB, glTF, VRM, FBX, PMX, PMD…) and draw it with Fourier series in x, y and z. Models with bones can move. Five samples are included, one of them a moving doll.'),
    ],
    img_tips_h='Tips for better image results',
    img_tips=[
        'Images with a plain background and clear outlines work best.',
        'If you get too many messy lines, raise the “Edge threshold” or lower the “Number of lines” (Detailed view).',
        'After changing a setting, press “Rebuild with these settings” to process the same image again. “Number of lines: 1” joins everything into a single stroke.',
    ],
    open_h='Lines that don’t close are fine too',
    open_p='A Fourier series assumes the shape returns to where it started, so an open line would normally be joined by a straight segment and ripple there (the Gibbs phenomenon). FouriTre treats an open line as a path that goes there and back, and stops drawing at the end, so the open line comes back just as you drew it.',
    video_h='Turn a video into epicycles',
    video=[
        'In <b>Video</b> mode, pick a sample, choose a video file or turn on the camera. Each frame is outlined, the outlines are joined into one line, and that line is Fourier-transformed. During playback each frame is redrawn by a chain of circles.',
        'You can <b>change the number of circles while the video plays</b>: with few circles everything melts into rounded blobs, with many the original motion appears. The bar at the bottom lets you pause and seek.',
    ],
    video_tips=[
        'Simple, high-contrast videos (silhouettes, animation, line art) give the cleanest results.',
        'In Detailed view you can set the frames per second, the length to use (up to 60 s), the edge threshold, the points per frame and the playback speed.',
        '<b>Samples</b>: a dancer on stage, a dog and a cat at sunset, an aquarium, fireworks, a parade, a toy clock, a big wave, and a ball with a star. Each one has its own music.',
        '<b>Camera</b>: what the camera sees is redrawn by circles in real time. The button at the bottom stops the camera or switches between front and back.',
        'A WebM export keeps the sound of the video or the music of the sample.',
        'Videos and camera pictures are processed on your device and never uploaded. Long or large videos take a little longer, but you can start watching while the rest is prepared.',
    ],
    m3d_h='Draw 3D models with Fourier series',
    m3d=[
        'In <b>3D</b> mode, a model is cut into slices (contours) or its sharp edges are picked out, and those lines are joined into one 3D path. Fourier series in x, y and z turn each pair of terms into an <b>ellipse in 3D space</b>, and the chain of ellipses draws the model.',
        'Drag to rotate, use the wheel or pinch to zoom, and double-click to reset the view. Fifteen moving samples are included: four characters, a calico cat, a whale shark, a dragon, a bouquet, a Ferris wheel, a steam train, a castle, planets, a donut, a knot and polyhedra.',
    ],
    m3d_tips=[
        'Supported formats: OBJ, STL (binary / ASCII), GLB, glTF, VRM, FBX and MMD models (PMX / PMD). You can choose a model together with its textures, .mtl or .bin files, or one ZIP that holds them all. Compressed GLB (such as Draco) is not supported; export it without compression.',
        'Rounded shapes look good as “Slices”, angular shapes as “Sharp edges” (Detailed view). You can also change the number of slices.',
        'Models you choose are processed on your device and never uploaded.',
        'The four character samples are official <a href="https://github.com/madjin/vrm-samples" rel="noopener">VRoid Studio sample models</a> (CC0). Picking one downloads about 7–10 MB from GitHub; after that the browser keeps it.',
    ],
    settings_h='Circle settings',
    settings=[
        ('Circles (1–2000)', 'How many frequency components to use. Fewer gives a simpler, rounder shape; more gets closer to the original. Change it with the slider, the − / + buttons or the ↑ ↓ keys.'),
        ('Grow from 1 circle', 'Starts from a single circle and adds more, so you can watch the shape converge.'),
        ('Drawing time (0.5–30 s)', 'Seconds to draw one full loop. The speed is the same on 60 Hz and 120 Hz screens.'),
        ('Line width (Detailed)', 'Thickness of the traced line.'),
        ('Colors (Detailed)', 'Change the colors of the line, circles, background and pattern. The background can be a grid, dots or none, and the pattern spacing is adjustable.'),
    ],
    effects_h='Effects',
    effects=[
        ('Rainbow', 'Draws the line in rainbow colors.'),
        ('Sparkle', 'Sparkling particles fly from the pen tip.'),
        ('Mirror', 'Also draws a reflection across an axis. You can change the angle and position of the mirror and show or hide the axis.'),
        ('Show circles (Detailed)', 'Show or hide the spinning circles.'),
        ('Loop (Detailed)', 'Keeps redrawing the same shape instead of leaving the finished line.'),
        ('In sync (Detailed)', 'With several outlines, they all finish at the same time. When off, smaller outlines finish sooner.'),
    ],
    edit_h='Editing (Detailed view)',
    edit=[
        '<b>Move</b>: turn it on and drag near a shape to move it.',
        '<b>Copy / Paste</b>: turn on Copy and click a shape, then press Paste to add a slightly shifted copy.',
        '<b>Tap to delete</b>: turn it on and click to delete the nearest shape. “Clear all” removes everything (you can undo it).',
        '<b>Undo / Redo</b>: up to 40 steps. On phones the buttons are in the bar at the bottom.',
        '<b>Save / Open project</b>: save your lines and settings as a file and continue later.',
    ],
    keys_h='Keyboard shortcuts',
    keys=[(K_SPACE, 'Play / pause'), (K_R, 'Restart'), (K_UPDN, 'More / fewer circles'), (K_UNDO, 'Undo'), (K_REDO, 'Redo'), (K_CP, 'Copy the last shape / paste (Detailed view)'), (K_ESC, 'Close a dialog or the Labs')],
    keys_note='On a Mac, use <kbd>⌘</kbd> instead of <kbd>Ctrl</kbd>. While typing in a text box, these keys work on the text as usual.',
    export_h='Saving and exporting', export_intro='Press “Export” in the header to choose a format and file name.',
    export=[
        '<b>PNG / JPEG</b>: saves the current canvas as an image.',
        '<b>PNG (transparent)</b>: an image with a transparent background, handy for video editing and design.',
        '<b>Video (WebM)</b>: records the animation from the start.',
        '<b>Animated GIF</b>: a looping GIF that plays anywhere, e.g. on social media or in slides.',
        '<b>Project data (JSON)</b>: saves your lines and settings. Open it later with “Open project” to keep editing.',
    ],
    labs_h='Labs: Fourier in everyday tech',
    labs_intro='Open the Labs from the panel to try, hands on, how “keep the big parts, drop the small ones” powers the compression you use every day. Everything runs in your browser.',
    labs_cards=[
        ('Image compression (JPEG)', 'Splits a picture into 8×8 tiles and turns each into frequency “ingredients” (the DCT). Lower the quality and watch blocks appear, along with the estimated file size and a quality score. You can also keep only the strongest frequencies of the whole image and see its spectrum.'),
        ('Audio compression (MP3)', 'Cuts a sound into short pieces and Fourier-transforms each one. Keep only a few strong components, or try a simplified MP3-like compression by bitrate, and compare the original and processed sound with spectrograms. Use the sample tune or your own audio file.'),
        ('More frequency analysis · Bonus', 'One signal seen four ways: the Fourier transform, the short-time Fourier transform, the wavelet transform and the Laplace transform. A playful extra for seeing what each method is good at.'),
    ],
    labs_note='The MP3 lab is a simplified re-creation for learning, not a real MP3 encoder. Each lab has Simple and Detailed views too.',
    mobile_h='On phones and tablets',
    mobile=[
        'On phones the settings panel is hidden so the canvas fills the screen. Tap the <b>settings button at the top right</b> and the panel slides up from the bottom. Touch the canvas and it closes, so you can start drawing right away.',
        'Play, restart, undo and redo are in the bar at the bottom. Swipe with one finger to draw; for fine detail, a tablet and stylus work best.',
    ],
    mobile_alt='FouriTre on a smartphone with the settings panel open',
    math_h='How the Fourier transform works',
    m1_h='1. Turn the line into complex numbers',
    m1='The line is resampled into N evenly spaced points. Treating each point (x, y) as the complex number <b>z = x + iy</b> turns the line into the sequence z[0], z[1], …, z[N−1].',
    m2_h='2. Split it into frequencies with the discrete Fourier transform',
    m2='Each resulting X[k] is one circle, defined by three properties (FouriTre computes it with the fast Fourier transform, FFT):',
    m2_table=[('Amplitude |X[k]|', 'The radius of the circle'), ('Frequency k', 'How many turns it makes per cycle (negative means it spins backwards)'), ('Phase arg X[k]', 'The angle it starts at')],
    m3_h='3. Chain the circles to redraw the line',
    m3='Place each circle’s center on the tip of the previous one, from the largest radius to the smallest, and the last tip traces z(t). These are <b>epicycles</b>. Large components shape the outline most, so a few circles already show the rough form and more circles add the detail. <b>JPEG and MP3 compression</b> rely on the same idea of dropping the less important frequency components.',
    m3_note='Epicycles were first used in ancient Greek astronomy to explain how planets move. From the point of view of Fourier series, enough circles can describe any periodic path.',
    faq_h='FAQ',
    faq=[
        ('Is FouriTre free?', 'Yes. There is nothing to sign up for or install; just open it in your browser.'),
        ('Are my drawings, images, videos or models uploaded to a server?', 'No. The Fourier transform, edge detection, video analysis, 3D processing and the Labs all run in your browser, and your files are never sent to a server.'),
        ('What changes when I add more circles?', 'The number of circles is the number of frequency components. With few, the shape is round and blurry; with more, corners and details match the original. You can use up to 2000.'),
        ('Which video and 3D formats can I use?', 'Any video your browser can play, including iPhone videos (MOV). For iPhone “High Efficiency” (HEVC) videos, use Safari or set Settings › Camera › Formats to “Most Compatible”. For 3D models: OBJ, STL, GLB, glTF, VRM, FBX, PMX and PMD (also in a ZIP; not Draco-compressed).'),
        ('Does it work on phones?', 'Yes. Draw on the canvas with your finger and open the settings panel with the button at the top right.'),
        ('Can I save my animation?', 'From Export you can save PNG, transparent PNG and JPEG images, a WebM video, an animated GIF, and a JSON project you can edit again later.'),
    ],
    end_h='Try it now', end_p='One stroke is all it takes to get a feel for the Fourier transform.', end_cta='Open FouriTre →',
)

T['ja'] = dict(
    skip='本文へ移動',
    cap_qs='一筆書きした線を回る円がなぞり直します。円の数を減らすと形が丸くなります。',
    cap_img='画像から見つけた輪郭をエピサイクルでなぞります（お手本の「フーリエの肖像」）。',
    cap_text='「Fourier ♥」の文字を輪郭に変換。',
    cap_fx='鏡 + 虹色 + キラキラ。',
    cap_conv='「1個から増やして見る」：円が増えるほど元の猫に近づきます。',
    cap_video='サンプル動画を1コマずつ描き直し、再生中に円の数を変えているところ。',
    cap_3d='結び目を3Dのフーリエ級数で描画。円は空間の楕円になります。',
    cap_lab='画像のラボ：JPEGの画質を下げたあと、画像全体の強い周波数だけを残してみる。',
    title='FouriTre 使い方ガイド | フーリエ変換とエピサイクルで絵・動画・3Dを描く',
    description='FouriTre（フーリトレ）は、手描きの線・画像・文字・動画・3Dモデルをフーリエ変換し、回転する円（エピサイクル）の連なりで描き直す無料のWebアプリです。全機能の使い方、JPEG・MP3の圧縮を体験できるラボ、離散フーリエ変換（DFT）のしくみを解説します。',
    ogtitle='FouriTre 使い方ガイド | フーリエ変換エピサイクル描画ツール',
    ogdesc='描いた線や動画・3Dモデルを回転する円で再現する無料Webアプリ FouriTre の使い方と、フーリエ変換のしくみを解説。',
    ld_headline='FouriTre 使い方ガイド', ld_crumb='使い方ガイド',
    ld_about=['フーリエ変換', '離散フーリエ変換', 'エピサイクル', 'JPEG', 'ウェーブレット'],
    nav_start='はじめかた', nav_labs='体験ラボ', nav_math='しくみ', nav_open='アプリを開く',
    eyebrow='How to use FouriTre',
    h1='回る円で、<br>なんでも描き直す。',
    lead='<b>FouriTre</b>（フーリトレ）は、手描きの線・画像・文字・<b>動画</b>・<b>3Dモデル</b>を<b>フーリエ変換</b>し、回転する円（<b>エピサイクル</b>）の連なりで描き直すWebアプリです。このページでは全機能の使い方と、背景にある数学を紹介します。',
    cta='さっそく描いてみる →',
    badges=['無料', '登録・インストール不要', 'PC / スマホ / タブレット', '5言語対応'],
    hero_alt='FouriTre がフーリエの肖像の輪郭をカラフルなエピサイクルで描き直している画面',
    toc_title='目次',
    toc=['FouriTre とは', '3ステップで始める', 'かんたん と くわしく', '6つの入力モード', '動画', '3Dモデル', '円の設定', 'エフェクト', '編集', '保存と書き出し', '体験ラボ', 'スマホ・タブレット', 'フーリエ変換のしくみ', 'よくある質問'],
    what_h='FouriTre とは？',
    what=[
        'どんな閉じた曲線も、違う速さで回る円をつなげた先端の軌跡として表せます。これが<b>フーリエ級数</b>の考え方で、FouriTre はそれを目で見て、手でさわって確かめられるビジュアルツールです。',
        'キャンバスに線を描くと、<b>離散フーリエ変換（DFT）</b>で周波数ごとの成分に分解されます。成分ひとつがひとつの円になり、大きい順につなげると最後の先端があなたの線をなぞり直します。円が少ないと丸くぼやけた形に、増やすと細部が戻ってきます。すべてリアルタイムです。',
        '動画や3Dモデルも描けるほか、<b>体験ラボ</b>では同じ考え方が JPEG や MP3 の圧縮でどう使われているかを試せます。フーリエ変換の教材にも、楽しいアニメーションづくりにも使えます。',
    ],
    qs_h='3ステップで始める',
    qs_steps=[
        ('アプリを開く', 'ブラウザで <a href="/?lang=ja">fouritre.vercel.app</a> を開きます。最初は「手描き」モードです。'),
        ('一筆書きする', 'マウスか指でドラッグして離すと、回る円が現れて線をなぞり直します。'),
        ('円の数を変える', 'パネルの「円の数」スライダーを動かします（スマホは右上の設定ボタンから）。気に入ったら「書き出し」で保存しましょう。'),
    ],
    qs_note='ヒント：描くのが面倒なら「お手本」でハートや星を選ぶか、画面下の「おまかせ」を押してみてください。',
    ui_h='「かんたん」と「くわしく」',
    ui=[
        '画面左上で表示を2種類に切り替えられます。<b>かんたん</b>は、何を描くか・円の数・描く時間・3つのエフェクトだけを表示します。最初はこちらなので、説明を読まなくてもすぐ始められます。',
        '<b>くわしく</b>にすると、手ブレ補正やなめらかさ、輪郭の感度、色と背景、追加のエフェクト、移動・コピー・削除の道具、作品の保存、動画や3Dの細かい設定まですべて表示されます。選んだ表示は次回も覚えています。',
    ],
    modes_h='6つの入力モード', modes_intro='「何を描く？」で、エピサイクルにするものを選びます。',
    modes_cards=[
        ('手描き', 'マウスや指で自由に描きます。「くわしく」では「手ブレ補正」で震えを抑え、「仕上げのなめらかさ」で描き終えた線の角を丸められます。'),
        ('画像', '写真やイラストを読み込むと、輪郭を自動で見つけて線にします。「フーリエの肖像」でも試せます。「くわしく」では輪郭の感度や線の本数を調整できます。'),
        ('文字', '文字や絵文字の輪郭をなぞります。改行もでき、手持ちのフォントファイル（TTF / OTF / WOFF）も使えます。'),
        ('お手本', '星・ハート・無限・π・蝶・矩形波・猫・渦巻・DNA・フーリエの肖像をワンタップで呼び出せます。'),
        ('動画', '動画の1コマずつの輪郭を円の連鎖で描き直し、パラパラ漫画にします。音楽つきのサンプル8本と、カメラ入力つき。'),
        ('3D', '3Dモデル（OBJ・STL・GLB・glTF・VRM・FBX・PMX・PMD など）を読み込み、x・y・z の3方向のフーリエ級数で描きます。ボーン入りのモデルは動かせます。動く人形を含むサンプル5種類つき。'),
    ],
    img_tips_h='画像をきれいに変換するコツ',
    img_tips=[
        '背景が無地で、輪郭がはっきりした画像ほどきれいに描けます。',
        '線がごちゃごちゃするときは「輪郭の感度」を上げるか「線の本数」を減らします（「くわしく」表示）。',
        '設定を変えたら「この設定で作り直す」で同じ画像を処理し直せます。線の本数を1にすると全体を一筆書きにします。',
    ],
    open_h='始点と終点がつながっていない線もOK',
    open_p='フーリエ級数は形が始点に戻ってくることを前提にしているため、開いた線をそのまま変換すると両端が直線で結ばれ、そこに波打ち（ギブズ現象）が出ます。FouriTre は開いた線を「行って戻ってくる」道として計算し、終点で描くのを止めるので、描いたとおりの開いた線が再現されます。',
    video_h='動画をエピサイクルにする',
    video=[
        '<b>動画</b>モードでサンプルか動画ファイルを選ぶ（またはカメラを使う）と、1コマずつ輪郭を見つけて一本の線につなぎ、フーリエ変換します。再生中は各コマが円の連鎖で描き直されます。',
        '<b>再生しながら円の数を変えられます</b>。円が少ないと全体が丸いかたまりに溶け、増やすと元の動きが浮かび上がります。下のバーで一時停止やシークもできます。',
    ],
    video_tips=[
        'シルエット・アニメ・線画など、シンプルでコントラストの強い動画ほどきれいに描けます。',
        '「くわしく」では、1秒あたりのコマ数、使う長さ（最大60秒）、輪郭の感度、1コマの点の数、再生速度を変えられます。',
        '<b>サンプル</b>：ステージ、柴犬と猫、水族館、花火、行進、からくり時計、波と富士、ボールと星の8本。それぞれに音楽がつきます。',
        '<b>カメラ</b>：写っているものを、その場で円が描き直します。下のボタンで、停止と前後のカメラの切り替えができます。',
        'WebM で書き出すと、動画の音声やサンプルの音楽も入ります。',
        '動画やカメラの映像はこの端末の中だけで処理され、アップロードされません。長い動画や大きな動画は少し時間がかかりますが、残りを準備しているあいだに見始められます。',
    ],
    m3d_h='3Dモデルをフーリエ級数で描く',
    m3d=[
        '<b>3D</b>モードでは、モデルを輪切り（等高線）にするか、とがった辺を拾い出して、一本の3Dの線にまとめます。x・y・z それぞれのフーリエ級数で、項のペアが<b>3D空間の楕円</b>になり、楕円の連鎖がモデルを描きます。',
        'ドラッグで回転、ホイールやピンチで拡大縮小、ダブルクリックで視点を元に戻せます。動くサンプルが15種類あります（キャラクター4人、三毛猫、ジンベエザメ、龍、花束、観覧車、機関車、お城、惑星、ドーナツ、結び目、多面体）。',
    ],
    m3d_tips=[
        '対応形式：OBJ、STL（バイナリ / ASCII）、GLB、glTF、VRM、FBX、MMD のモデル（PMX / PMD）。テクスチャーや .mtl・.bin と一緒に選んでも、まとめた ZIP を1つ選んでも読み込めます。Draco などで圧縮された GLB には対応していないので、圧縮なしで書き出してください。',
        '丸い形は「輪切り」、角ばった形は「とがった辺」がおすすめです（「くわしく」表示）。輪切りの枚数も変えられます。',
        '自分で選んだモデルはこの端末の中だけで処理され、アップロードされません。',
        'サンプルのキャラクター4人は、<a href="https://github.com/madjin/vrm-samples" rel="noopener">VRoid Studio の公式サンプルモデル</a>（CC0）です。選ぶと GitHub から7〜10MBほどを取り寄せ、次からはブラウザに保存した分を使います。',
    ],
    settings_h='円の設定',
    settings=[
        ('円の数（1〜2000）', '使う周波数成分の数です。少ないほど丸くシンプルに、多いほど元の線に近づきます。スライダー、− / + ボタン、↑ ↓ キーで変えられます。'),
        ('1個から増やして見る', '円1個から始めて少しずつ増やし、形が近づいていく様子を見せます。'),
        ('描く時間（0.5〜30秒）', '1周を描くのにかかる秒数です。60Hz でも 120Hz の画面でも同じ速さになります。'),
        ('線の太さ（くわしく）', 'なぞる線の太さです。'),
        ('色（くわしく）', '線・円・背景・模様の色を変えられます。背景は方眼・ドット・なしから選べ、模様の間隔も調整できます。'),
    ],
    effects_h='エフェクト',
    effects=[
        ('虹色', '線を虹色のグラデーションで描きます。'),
        ('キラキラ', 'ペン先からキラキラした粒が飛び散ります。'),
        ('鏡', '軸で反転した線も同時に描きます。鏡の角度と位置を変えたり、軸を表示・非表示にしたりできます。'),
        ('円を表示（くわしく）', '回る円の表示・非表示を切り替えます。'),
        ('くり返す（くわしく）', '描き終えた線を残さず、同じ形を何度も描き直します。'),
        ('同時に描く（くわしく）', '輪郭が複数あるとき、全部を同時に描き終えます。オフにすると小さい輪郭ほど早く描き終わります。'),
    ],
    edit_h='編集（「くわしく」表示）',
    edit=[
        '<b>移動</b>：オンにして図形の近くをドラッグすると、その図形を動かせます。',
        '<b>コピー / 貼り付け</b>：「コピー」をオンにして図形をクリックし、「貼り付け」を押すと少しずらして複製します。',
        '<b>選んで消す</b>：オンにしてクリックすると、いちばん近い図形を消します。「ぜんぶ消す」はすべて消します（元に戻せます）。',
        '<b>元に戻す / やり直す</b>：40手前までさかのぼれます。スマホでは画面下のバーにあります。',
        '<b>作品を保存 / 開く</b>：線と設定をファイルに保存して、あとで続きから編集できます。',
    ],
    keys_h='キーボードショートカット',
    keys=[(K_SPACE, '再生 / 一時停止'), (K_R, '最初から'), (K_UPDN, '円を増やす / 減らす'), (K_UNDO, '元に戻す'), (K_REDO, 'やり直す'), (K_CP, '最後の図形をコピー / 貼り付け（くわしく表示）'), (K_ESC, 'ダイアログや体験ラボを閉じる')],
    keys_note='Mac では <kbd>Ctrl</kbd> のかわりに <kbd>⌘</kbd> を使います。テキスト入力中は、これらのキーはふつうに文字の操作になります。',
    export_h='保存と書き出し', export_intro='ヘッダーの「書き出し」から、形式とファイル名を選んで保存できます。',
    export=[
        '<b>PNG / JPEG</b>：いまのキャンバスを画像として保存します。',
        '<b>PNG（背景透過）</b>：背景が透明な画像です。動画編集やデザインの素材に便利です。',
        '<b>動画（WebM）</b>：アニメーションを最初から録画します。',
        '<b>GIFアニメ</b>：SNS やスライドなど、どこでも再生できるループ GIF です。',
        '<b>作品データ（JSON）</b>：線と設定を保存します。あとで「作品を開く」から読み込めば続きを編集できます。',
    ],
    labs_h='体験ラボ：身近な技術の中のフーリエ',
    labs_intro='パネルの「体験ラボ」から、「大きい成分だけ残して小さい成分を捨てる」という考え方が、毎日使っている圧縮技術でどう働いているかをさわって確かめられます。すべてブラウザの中で動きます。',
    labs_cards=[
        ('画像の圧縮（JPEG）', '写真を8×8のマスに分け、マスごとに「模様の成分」（DCT）に分解します。画質を下げるとブロックが現れていく様子を、推定ファイルサイズや画質の数値と一緒に確かめられます。画像全体の強い周波数だけを残す実験や、スペクトルの表示もできます。'),
        ('音の圧縮（MP3）', '音を短い区間に区切って、区間ごとにフーリエ変換します。強い成分だけを残したり、ビットレートを選ぶ簡易的な MP3 風の圧縮を試したりして、元の音と加工後の音をスペクトログラムで聞き比べられます。サンプル曲か手持ちの音声ファイルで試せます。'),
        ('周波数解析いろいろ・おまけ', 'ひとつの信号を、フーリエ変換・短時間フーリエ変換・ウェーブレット変換・ラプラス変換の4つの見方で比べます。それぞれの得意・不得意がわかる、おまけのコーナーです。'),
    ],
    labs_note='音のラボは学習用に簡略化した再現で、本物の MP3 エンコーダーではありません。各ラボにも「かんたん」と「くわしく」があります。',
    mobile_h='スマホ・タブレットで使う',
    mobile=[
        'スマホではキャンバスを広く使えるよう、設定パネルは隠れています。<b>右上の設定ボタン</b>をタップするとパネルが下からせり上がります。キャンバスに触れると自動で閉じるので、すぐ描き始められます。',
        '再生・最初から・元に戻す・やり直すは画面下のバーにあります。指1本でなぞると線が描けます。細かい線を描くならタブレットとペンがおすすめです。',
    ],
    mobile_alt='スマートフォンで FouriTre の設定パネルを開いた画面',
    math_h='フーリエ変換のしくみ',
    m1_h='1. 線を複素数の列にする',
    m1='線を等間隔の N 個の点に取り直します。各点の座標 (x, y) を複素数 <b>z = x + iy</b> とみなすと、線は複素数の列 z[0], z[1], …, z[N−1] になります。',
    m2_h='2. 離散フーリエ変換で周波数に分ける',
    m2='得られたひとつの X[k] がひとつの円で、次の3つで決まります（FouriTre は高速フーリエ変換 FFT で計算しています）：',
    m2_table=[('振幅 |X[k]|', '円の半径'), ('周波数 k', '1周期に何回まわるか（負なら逆回転）'), ('位相 arg X[k]', '回り始めの角度')],
    m3_h='3. 円をつなげて線を描き直す',
    m3='半径の大きい順に、前の円の先端に次の円の中心を置いていくと、最後の先端が z(t) を描きます。これが<b>エピサイクル</b>です。大きい成分ほど形への影響が大きいので、少しの円でもおおまかな形が見え、円を増やすと細部が加わります。<b>JPEG や MP3 の圧縮</b>も、影響の小さい周波数成分を捨てるという同じ考え方にもとづいています。',
    m3_note='エピサイクル（周転円）は、もともと古代ギリシャの天文学で惑星の動きを説明するために使われました。フーリエ級数の立場から見ると、円を十分たくさん使えば、どんな周期的な軌跡も表せます。',
    faq_h='よくある質問',
    faq=[
        ('FouriTre は無料ですか？', 'はい、無料です。登録やインストールは不要で、ブラウザで開くだけで使えます。'),
        ('描いた絵や画像・動画・3Dモデルはサーバーに送られますか？', 'いいえ。フーリエ変換、輪郭の検出、動画の解析、3Dの処理、体験ラボはすべてブラウザの中で計算され、ファイルがサーバーに送られることはありません。'),
        ('円の数を増やすと何が変わりますか？', '円の数は使う周波数成分の数です。少ないと丸くぼやけた形に、増やすと角や細部まで元の線に近づきます。最大2000個まで使えます。'),
        ('どんな動画や3Dファイルが使えますか？', '動画はブラウザで再生できる形式（MP4・WebM・iPhone の MOV など）が使えます。iPhone の「高効率」（HEVC）で撮った動画が開けないときは、Safari で開くか、「設定 > カメラ > フォーマット」を「互換性優先」にしてください。3Dモデルは OBJ・STL・GLB・glTF・VRM・FBX・PMX・PMD（ZIP も可、Draco 圧縮なし）に対応しています。'),
        ('スマホでも使えますか？', 'はい。指でキャンバスに描けます。設定は右上のボタンからパネルを開いて変更します。'),
        ('作ったアニメーションは保存できますか？', '「書き出し」から PNG・透過 PNG・JPEG の画像、WebM 動画、GIF アニメ、あとで編集し直せる JSON の作品データを保存できます。'),
    ],
    end_h='さっそく試してみよう', end_p='一筆書くだけで、フーリエ変換がぐっと身近になります。', end_cta='FouriTre を開く →',
)

T['es'] = dict(
    skip='Saltar al contenido',
    cap_qs='Dibuja un trazo y los círculos giratorios lo redibujan. Con menos círculos la forma se vuelve más redonda.',
    cap_img='Contornos encontrados en una imagen y trazados con epiciclos (el retrato de Fourier incluido).',
    cap_text='El texto “Fourier ♥” convertido en contornos.',
    cap_fx='Espejo + Arcoíris + Destellos.',
    cap_conv='Crecer desde 1 círculo: cuantos más círculos, más se parece al gato original.',
    cap_video='El vídeo de ejemplo redibujado fotograma a fotograma, cambiando el número de círculos mientras se reproduce.',
    cap_3d='Un nudo dibujado con series de Fourier en 3D. Los círculos se convierten en elipses en el espacio.',
    cap_lab='Laboratorio de imagen: bajando la calidad JPEG y luego conservando solo las frecuencias más fuertes de toda la imagen.',
    title='Guía de FouriTre | Dibuja con la transformada de Fourier y epiciclos: imágenes, vídeo y 3D',
    description='FouriTre es una app web gratuita que redibuja tus dibujos, imágenes, textos, vídeos y modelos 3D con cadenas de círculos giratorios (epiciclos) usando la transformada de Fourier. Esta guía explica todas las funciones, los laboratorios sobre la compresión JPEG y MP3 y cómo funciona la transformada discreta de Fourier (DFT).',
    ogtitle='Guía de FouriTre | Dibujo con epiciclos y la transformada de Fourier',
    ogdesc='Cómo usar FouriTre, la app web gratuita que redibuja tus trazos, vídeos y modelos 3D con círculos giratorios, y cómo funciona la transformada de Fourier que hay detrás.',
    ld_headline='Guía de FouriTre', ld_crumb='Guía',
    ld_about=['Transformada de Fourier', 'Transformada discreta de Fourier', 'Epiciclo', 'JPEG', 'Ondícula'],
    nav_start='Empezar', nav_labs='Laboratorios', nav_math='Cómo funciona', nav_open='Abrir la app',
    eyebrow='How to use FouriTre',
    h1='Redibuja lo que quieras<br>con círculos que giran.',
    lead='<b>FouriTre</b> aplica la <b>transformada de Fourier</b> a tus dibujos, imágenes, textos, <b>vídeos</b> y <b>modelos 3D</b>, y los redibuja con una cadena de círculos giratorios (<b>epiciclos</b>). Esta guía explica todas las funciones y las matemáticas que hay detrás.',
    cta='Empezar a dibujar →',
    badges=['Gratis', 'Sin registro ni instalación', 'PC / móvil / tableta', '5 idiomas'],
    hero_alt='FouriTre redibujando los contornos del retrato de Fourier con epiciclos de colores',
    toc_title='Contenido',
    toc=['¿Qué es FouriTre?', 'Empieza en 3 pasos', 'Sencillo y Detallado', 'Seis modos de entrada', 'Vídeo', 'Modelos 3D', 'Ajustes de los círculos', 'Efectos', 'Edición', 'Guardar y exportar', 'Laboratorios', 'En móviles y tabletas', 'Cómo funciona la transformada de Fourier', 'Preguntas frecuentes'],
    what_h='¿Qué es FouriTre?',
    what=[
        'Cualquier curva cerrada puede verse como el camino que traza la punta de una cadena de círculos que giran a distintas velocidades. Esa es la idea de las <b>series de Fourier</b>, y FouriTre es una herramienta visual para verla y jugar con ella.',
        'Dibuja un trazo en el lienzo y la <b>transformada discreta de Fourier (DFT)</b> lo descompone en componentes de frecuencia. Cada componente es un círculo; encadenados del más grande al más pequeño, la última punta redibuja tu línea. Con pocos círculos la forma es redonda y borrosa; con más, vuelven los detalles, todo en tiempo real.',
        'También funciona con vídeos y modelos 3D, y en los <b>Laboratorios</b> puedes probar cómo la misma idea hace posible la compresión JPEG y MP3. Sirve como material didáctico sobre la transformada de Fourier o, simplemente, para crear animaciones divertidas.',
    ],
    qs_h='Empieza en 3 pasos',
    qs_steps=[
        ('Abre la app', 'Abre <a href="/?lang=es">fouritre.vercel.app</a> en tu navegador. Empieza en el modo “Dibujar”.'),
        ('Dibuja un trazo', 'Arrastra con el ratón o el dedo y suelta. Aparecen círculos giratorios que redibujan tu línea.'),
        ('Cambia el número de círculos', 'Mueve el control “Círculos” del panel (en el móvil, toca el botón de ajustes arriba a la derecha). Cuando te guste, guárdalo con “Exportar”.'),
    ],
    qs_note='Consejo: ¿no quieres dibujar? Elige un corazón o una estrella en “Ejemplos”, o pulsa “Al azar” en la parte inferior de la pantalla.',
    ui_h='Sencillo y Detallado',
    ui=[
        'Hay dos vistas, que se cambian arriba a la izquierda. <b>Sencillo</b> muestra solo lo esencial: qué dibujar, el número de círculos, el tiempo de dibujo y tres efectos. Es la vista inicial, así que puedes empezar sin leer nada.',
        '<b>Detallado</b> muestra todos los ajustes: estabilizador y suavizado, umbral de bordes, colores y fondo, efectos extra, herramientas para mover / copiar / borrar, guardar proyectos y los ajustes finos de vídeo y 3D. Tu elección se recuerda para la próxima vez.',
    ],
    modes_h='Seis modos de entrada', modes_intro='Elige qué convertir en epiciclos en “¿Qué dibujar?”.',
    modes_cards=[
        ('Dibujar', 'Dibuja libremente con el ratón o el dedo. En la vista Detallado, el “Estabilizador” reduce el temblor y el “Suavizado” redondea el trazo terminado.'),
        ('Imagen', 'Carga una foto o ilustración; sus contornos se detectan automáticamente y se convierten en líneas. Prueba con el retrato de Fourier incluido. En Detallado puedes ajustar el umbral de bordes y el número de líneas.'),
        ('Texto', 'Traza el contorno de un texto o emoji. Admite varias líneas y puedes cargar tu propia fuente (TTF / OTF / WOFF).'),
        ('Ejemplos', 'Estrella, corazón, infinito, π, mariposa, onda cuadrada, gato, espiral, ADN y el retrato de Fourier, a un toque.'),
        ('Vídeo', 'Se detecta el contorno de cada fotograma de un vídeo y los círculos lo redibujan como un folioscopio. Incluye ocho ejemplos con música y entrada de cámara en directo.'),
        ('3D', 'Carga un modelo 3D (OBJ, STL, GLB, glTF, VRM, FBX, PMX, PMD…) y dibújalo con series de Fourier en x, y y z. Los modelos con huesos pueden moverse. Incluye cinco ejemplos, uno de ellos un muñeco que se mueve.'),
    ],
    img_tips_h='Consejos para convertir mejor las imágenes',
    img_tips=[
        'Las imágenes con fondo liso y contornos claros dan los mejores resultados.',
        'Si salen demasiadas líneas desordenadas, sube el “Umbral de bordes” o baja el “Número de líneas” (vista Detallado).',
        'Después de cambiar un ajuste, pulsa “Rehacer con estos ajustes” para procesar de nuevo la misma imagen. Con “Número de líneas: 1” todo se une en un solo trazo.',
    ],
    open_h='Las líneas que no se cierran también valen',
    open_p='Una serie de Fourier supone que la forma vuelve a su punto de partida, así que una línea abierta normalmente se uniría con un segmento recto y ondularía ahí (el fenómeno de Gibbs). FouriTre trata la línea abierta como un camino de ida y vuelta y deja de dibujar al final, de modo que la línea abierta aparece tal como la dibujaste.',
    video_h='Convierte un vídeo en epiciclos',
    video=[
        'En el modo <b>Vídeo</b>, elige un ejemplo o un archivo de vídeo, o activa la cámara. Se detecta el contorno de cada fotograma, los contornos se unen en una sola línea y esa línea se transforma con Fourier. Durante la reproducción, cada fotograma lo redibuja una cadena de círculos.',
        'Puedes <b>cambiar el número de círculos mientras el vídeo se reproduce</b>: con pocos círculos todo se funde en manchas redondeadas; con muchos aparece el movimiento original. La barra inferior permite pausar y buscar.',
    ],
    video_tips=[
        'Los vídeos sencillos y con mucho contraste (siluetas, animación, dibujos de línea) dan los resultados más limpios.',
        'En la vista Detallado puedes ajustar los fotogramas por segundo, la duración a usar (hasta 60 s), el umbral de bordes, los puntos por fotograma y la velocidad.',
        '<b>Ejemplos</b>: un escenario, un perro y un gato al atardecer, un acuario, fuegos artificiales, un desfile, un reloj de juguete, una gran ola, y una pelota con una estrella. Cada uno tiene su propia música.',
        '<b>Cámara</b>: los círculos redibujan en directo lo que ve la cámara. Con los botones de abajo puedes pararla o cambiar entre la delantera y la trasera.',
        'Al exportar en WebM se conserva el sonido del vídeo o la música del ejemplo.',
        'Los vídeos y las imágenes de la cámara se procesan en tu dispositivo y nunca se suben. Los vídeos largos o grandes tardan un poco más, pero puedes empezar a verlos mientras se prepara el resto.',
    ],
    m3d_h='Dibuja modelos 3D con series de Fourier',
    m3d=[
        'En el modo <b>3D</b>, el modelo se corta en capas (curvas de nivel) o se extraen sus aristas marcadas, y esas líneas se unen en un solo camino 3D. Las series de Fourier en x, y y z convierten cada par de términos en una <b>elipse en el espacio 3D</b>, y la cadena de elipses dibuja el modelo.',
        'Arrastra para girar, usa la rueda o pellizca para hacer zoom y haz doble clic para restablecer la vista. Hay quince ejemplos con movimiento: cuatro personajes, un gato tricolor, un tiburón ballena, un dragón, un ramo, una noria, un tren de vapor, un castillo, planetas, una dona, un nudo y poliedros.',
    ],
    m3d_tips=[
        'Formatos: OBJ, STL (binario / ASCII), GLB, glTF, VRM, FBX y modelos de MMD (PMX / PMD). Puedes elegir el modelo junto con sus texturas, .mtl o .bin, o un único ZIP que lo contenga todo. Los GLB comprimidos (por ejemplo con Draco) no son compatibles; expórtalos sin compresión.',
        'Las formas redondeadas quedan bien con “Cortes”, y las angulosas con “Aristas marcadas” (vista Detallado). También puedes cambiar el número de cortes.',
        'Los modelos que eliges se procesan en tu dispositivo y nunca se suben.',
        'Los cuatro personajes de ejemplo son <a href="https://github.com/madjin/vrm-samples" rel="noopener">modelos de muestra oficiales de VRoid Studio</a> (CC0). Al elegir uno se descargan unos 7–10 MB de GitHub; después el navegador lo guarda.',
    ],
    settings_h='Ajustes de los círculos',
    settings=[
        ('Círculos (1–2000)', 'Cuántos componentes de frecuencia se usan. Menos da una forma más simple y redonda; más se acerca al original. Cámbialo con el control, los botones − / + o las teclas ↑ ↓.'),
        ('Crecer desde 1 círculo', 'Empieza con un solo círculo y va añadiendo más, para que veas cómo converge la forma.'),
        ('Tiempo de dibujo (0,5–30 s)', 'Segundos para dibujar una vuelta completa. La velocidad es la misma en pantallas de 60 Hz y de 120 Hz.'),
        ('Grosor (Detallado)', 'Grosor de la línea trazada.'),
        ('Colores (Detallado)', 'Cambia los colores de la línea, los círculos, el fondo y el patrón. El fondo puede ser rejilla, puntos o nada, y el espaciado del patrón se puede ajustar.'),
    ],
    effects_h='Efectos',
    effects=[
        ('Arcoíris', 'Dibuja la línea con los colores del arcoíris.'),
        ('Destellos', 'De la punta del lápiz salen partículas brillantes.'),
        ('Espejo', 'Dibuja también el reflejo respecto a un eje. Puedes cambiar el ángulo y la posición del espejo y mostrar u ocultar el eje.'),
        ('Mostrar círculos (Detallado)', 'Muestra u oculta los círculos giratorios.'),
        ('Repetir (Detallado)', 'Redibuja la misma forma una y otra vez en lugar de dejar la línea terminada.'),
        ('A la vez (Detallado)', 'Con varios contornos, todos terminan al mismo tiempo. Si está desactivado, los contornos pequeños terminan antes.'),
    ],
    edit_h='Edición (vista Detallado)',
    edit=[
        '<b>Mover</b>: actívalo y arrastra cerca de una figura para moverla.',
        '<b>Copiar / Pegar</b>: activa Copiar y haz clic en una figura; luego pulsa Pegar para añadir una copia ligeramente desplazada.',
        '<b>Tocar para borrar</b>: actívalo y haz clic para borrar la figura más cercana. “Borrar todo” lo elimina todo (se puede deshacer).',
        '<b>Deshacer / Rehacer</b>: hasta 40 pasos. En el móvil los botones están en la barra inferior.',
        '<b>Guardar / Abrir proyecto</b>: guarda tus líneas y ajustes en un archivo y continúa más tarde.',
    ],
    keys_h='Atajos de teclado',
    keys=[(K_SPACE, 'Reproducir / pausar'), (K_R, 'Reiniciar'), (K_UPDN, 'Más / menos círculos'), (K_UNDO, 'Deshacer'), (K_REDO, 'Rehacer'), (K_CP, 'Copiar la última figura / pegar (vista Detallado)'), (K_ESC, 'Cerrar un diálogo o los Laboratorios')],
    keys_note='En Mac, usa <kbd>⌘</kbd> en lugar de <kbd>Ctrl</kbd>. Mientras escribes en un cuadro de texto, estas teclas funcionan con el texto de forma normal.',
    export_h='Guardar y exportar', export_intro='Pulsa “Exportar” en la cabecera para elegir el formato y el nombre del archivo.',
    export=[
        '<b>PNG / JPEG</b>: guarda el lienzo actual como imagen.',
        '<b>PNG (transparente)</b>: una imagen con fondo transparente, útil para edición de vídeo y diseño.',
        '<b>Vídeo (WebM)</b>: graba la animación desde el principio.',
        '<b>GIF animado</b>: un GIF en bucle que se reproduce en cualquier sitio, como redes sociales o presentaciones.',
        '<b>Datos del proyecto (JSON)</b>: guarda tus líneas y ajustes. Ábrelo más tarde con “Abrir proyecto” para seguir editando.',
    ],
    labs_h='Laboratorios: Fourier en la tecnología diaria',
    labs_intro='Abre los Laboratorios desde el panel para comprobar, con tus propias manos, cómo la idea de “conservar lo grande y descartar lo pequeño” hace posible la compresión que usas cada día. Todo se ejecuta en tu navegador.',
    labs_cards=[
        ('Compresión de imagen (JPEG)', 'Divide una imagen en bloques de 8×8 y descompone cada uno en “ingredientes” de frecuencia (la DCT). Baja la calidad y mira cómo aparecen los bloques, junto con el tamaño estimado y una puntuación de calidad. También puedes conservar solo las frecuencias más fuertes de toda la imagen y ver su espectro.'),
        ('Compresión de audio (MP3)', 'Corta un sonido en trozos cortos y aplica Fourier a cada uno. Conserva solo unos pocos componentes fuertes o prueba una compresión simplificada al estilo MP3 según la tasa de bits, y compara el sonido original y el procesado con espectrogramas. Usa la melodía de ejemplo o tu propio archivo de audio.'),
        ('Más análisis de frecuencia · Extra', 'Una señal vista de cuatro maneras: la transformada de Fourier, la transformada de Fourier de tiempo corto, la transformada de ondículas y la transformada de Laplace. Un extra para ver en qué es bueno cada método.'),
    ],
    labs_note='El laboratorio de MP3 es una recreación simplificada para aprender, no un codificador MP3 real. Cada laboratorio también tiene vista Sencilla y Detallada.',
    mobile_h='En móviles y tabletas',
    mobile=[
        'En el móvil, el panel de ajustes está oculto para que el lienzo ocupe toda la pantalla. Toca el <b>botón de ajustes arriba a la derecha</b> y el panel sube desde abajo. Al tocar el lienzo se cierra, para que puedas dibujar enseguida.',
        'Reproducir, reiniciar, deshacer y rehacer están en la barra inferior. Desliza un dedo para dibujar; para detalles finos, lo ideal es una tableta con lápiz.',
    ],
    mobile_alt='FouriTre en un smartphone con el panel de ajustes abierto',
    math_h='Cómo funciona la transformada de Fourier',
    m1_h='1. Convertir la línea en números complejos',
    m1='La línea se remuestrea en N puntos equidistantes. Si cada punto (x, y) se trata como el número complejo <b>z = x + iy</b>, la línea se convierte en la secuencia z[0], z[1], …, z[N−1].',
    m2_h='2. Separarla en frecuencias con la transformada discreta de Fourier',
    m2='Cada X[k] obtenido es un círculo, definido por tres propiedades (FouriTre lo calcula con la transformada rápida de Fourier, FFT):',
    m2_table=[('Amplitud |X[k]|', 'El radio del círculo'), ('Frecuencia k', 'Cuántas vueltas da por ciclo (negativa significa que gira al revés)'), ('Fase arg X[k]', 'El ángulo inicial')],
    m3_h='3. Encadenar los círculos para redibujar la línea',
    m3='Coloca el centro de cada círculo en la punta del anterior, del radio mayor al menor, y la última punta traza z(t). Son los <b>epiciclos</b>. Los componentes grandes son los que más definen la forma, así que pocos círculos ya muestran el contorno general y más círculos añaden detalle. La <b>compresión JPEG y MP3</b> se basa en la misma idea de descartar los componentes de frecuencia menos importantes.',
    m3_note='Los epiciclos se usaron por primera vez en la astronomía de la antigua Grecia para explicar el movimiento de los planetas. Desde el punto de vista de las series de Fourier, con suficientes círculos se puede describir cualquier trayectoria periódica.',
    faq_h='Preguntas frecuentes',
    faq=[
        ('¿FouriTre es gratis?', 'Sí. No hace falta registrarse ni instalar nada: basta con abrirlo en el navegador.'),
        ('¿Se suben mis dibujos, imágenes, vídeos o modelos a un servidor?', 'No. La transformada de Fourier, la detección de bordes, el análisis de vídeo, el procesamiento 3D y los Laboratorios se ejecutan en tu navegador, y tus archivos nunca se envían a un servidor.'),
        ('¿Qué cambia al añadir más círculos?', 'El número de círculos es el número de componentes de frecuencia. Con pocos, la forma es redonda y borrosa; con más, las esquinas y los detalles se parecen al original. Puedes usar hasta 2000.'),
        ('¿Qué formatos de vídeo y 3D puedo usar?', 'Cualquier vídeo que tu navegador pueda reproducir, incluidos los del iPhone (MOV). Para vídeos HEVC («Alta eficiencia») usa Safari o pon Ajustes › Cámara › Formatos en «Más compatible». Para modelos 3D: OBJ, STL, GLB, glTF, VRM, FBX, PMX y PMD (también en ZIP; sin compresión Draco).'),
        ('¿Funciona en el móvil?', 'Sí. Dibuja en el lienzo con el dedo y abre el panel de ajustes con el botón de arriba a la derecha.'),
        ('¿Puedo guardar mi animación?', 'Desde Exportar puedes guardar imágenes PNG, PNG transparente y JPEG, un vídeo WebM, un GIF animado y un proyecto JSON que puedes volver a editar más tarde.'),
    ],
    end_h='Pruébalo ahora', end_p='Basta un trazo para entender la transformada de Fourier.', end_cta='Abrir FouriTre →',
)

T['pt'] = dict(
    skip='Pular para o conteúdo',
    cap_qs='Desenhe um traço e os círculos giratórios o redesenham. Com menos círculos a forma fica mais redonda.',
    cap_img='Contornos encontrados numa imagem e traçados por epiciclos (o retrato de Fourier incluído).',
    cap_text='O texto “Fourier ♥” transformado em contornos.',
    cap_fx='Espelho + Arco-íris + Brilhos.',
    cap_conv='Crescer a partir de 1 círculo: quanto mais círculos, mais perto do gato original.',
    cap_video='O vídeo de exemplo redesenhado quadro a quadro, mudando o número de círculos durante a reprodução.',
    cap_3d='Um nó desenhado com séries de Fourier em 3D. Os círculos viram elipses no espaço.',
    cap_lab='Laboratório de imagem: baixando a qualidade JPEG e depois mantendo só as frequências mais fortes da imagem inteira.',
    title='Guia do FouriTre | Desenhe com a transformada de Fourier e epiciclos: imagens, vídeo e 3D',
    description='O FouriTre é um app web gratuito que redesenha seus desenhos, imagens, textos, vídeos e modelos 3D com cadeias de círculos giratórios (epiciclos) usando a transformada de Fourier. Este guia explica todas as funções, os laboratórios sobre compressão JPEG e MP3 e como funciona a transformada discreta de Fourier (DFT).',
    ogtitle='Guia do FouriTre | Desenho com epiciclos e a transformada de Fourier',
    ogdesc='Como usar o FouriTre, o app web gratuito que redesenha seus traços, vídeos e modelos 3D com círculos giratórios, e como funciona a transformada de Fourier por trás dele.',
    ld_headline='Guia do FouriTre', ld_crumb='Guia',
    ld_about=['Transformada de Fourier', 'Transformada discreta de Fourier', 'Epiciclo', 'JPEG', 'Wavelet'],
    nav_start='Começar', nav_labs='Laboratórios', nav_math='Como funciona', nav_open='Abrir o app',
    eyebrow='How to use FouriTre',
    h1='Redesenhe qualquer coisa<br>com círculos que giram.',
    lead='O <b>FouriTre</b> aplica a <b>transformada de Fourier</b> aos seus desenhos, imagens, textos, <b>vídeos</b> e <b>modelos 3D</b> e os redesenha com uma cadeia de círculos giratórios (<b>epiciclos</b>). Este guia explica todas as funções e a matemática por trás delas.',
    cta='Começar a desenhar →',
    badges=['Grátis', 'Sem cadastro nem instalação', 'PC / celular / tablet', '5 idiomas'],
    hero_alt='O FouriTre redesenhando os contornos do retrato de Fourier com epiciclos coloridos',
    toc_title='Conteúdo',
    toc=['O que é o FouriTre?', 'Comece em 3 passos', 'Simples e Detalhado', 'Seis modos de entrada', 'Vídeo', 'Modelos 3D', 'Ajustes dos círculos', 'Efeitos', 'Edição', 'Salvar e exportar', 'Laboratórios', 'No celular e no tablet', 'Como funciona a transformada de Fourier', 'Perguntas frequentes'],
    what_h='O que é o FouriTre?',
    what=[
        'Qualquer curva fechada pode ser vista como o caminho traçado pela ponta de uma cadeia de círculos girando em velocidades diferentes. Essa é a ideia das <b>séries de Fourier</b>, e o FouriTre é uma ferramenta visual para ver e brincar com ela.',
        'Desenhe um traço na tela e a <b>transformada discreta de Fourier (DFT)</b> o decompõe em componentes de frequência. Cada componente vira um círculo; encadeados do maior para o menor, a última ponta redesenha sua linha. Com poucos círculos a forma fica redonda e borrada; com mais, os detalhes voltam, tudo em tempo real.',
        'Também funciona com vídeos e modelos 3D, e nos <b>Laboratórios</b> você experimenta como a mesma ideia torna possível a compressão JPEG e MP3. Use como material didático sobre a transformada de Fourier ou só para criar animações divertidas.',
    ],
    qs_h='Comece em 3 passos',
    qs_steps=[
        ('Abra o app', 'Abra <a href="/?lang=pt">fouritre.vercel.app</a> no navegador. Ele começa no modo “Desenhar”.'),
        ('Desenhe um traço', 'Arraste com o mouse ou o dedo e solte. Círculos giratórios aparecem e redesenham sua linha.'),
        ('Mude o número de círculos', 'Mova o controle “Círculos” no painel (no celular, toque no botão de ajustes no canto superior direito). Quando gostar, salve com “Exportar”.'),
    ],
    qs_note='Dica: não quer desenhar? Escolha um coração ou uma estrela em “Exemplos”, ou toque em “Ao acaso” na parte de baixo da tela.',
    ui_h='Simples e Detalhado',
    ui=[
        'Há duas visualizações, alternadas no canto superior esquerdo. <b>Simples</b> mostra só o essencial: o que desenhar, o número de círculos, o tempo de desenho e três efeitos. É a visualização inicial, então você começa sem precisar ler nada.',
        '<b>Detalhado</b> mostra todos os ajustes: estabilizador e suavização, limiar de bordas, cores e fundo, efeitos extras, ferramentas de mover / copiar / apagar, salvar projetos e os ajustes finos de vídeo e 3D. Sua escolha fica salva para a próxima vez.',
    ],
    modes_h='Seis modos de entrada', modes_intro='Escolha o que transformar em epiciclos em “O que desenhar?”.',
    modes_cards=[
        ('Desenhar', 'Desenhe livremente com o mouse ou o dedo. No modo Detalhado, o “Estabilizador” reduz o tremor e a “Suavização” arredonda o traço pronto.'),
        ('Imagem', 'Carregue uma foto ou ilustração; os contornos são detectados automaticamente e viram linhas. Experimente o retrato de Fourier incluído. No Detalhado você ajusta o limiar de bordas e o número de linhas.'),
        ('Texto', 'Traça o contorno de textos ou emojis. Aceita várias linhas, e você pode carregar sua própria fonte (TTF / OTF / WOFF).'),
        ('Exemplos', 'Estrela, coração, infinito, π, borboleta, onda quadrada, gato, espiral, DNA e o retrato de Fourier, a um toque.'),
        ('Vídeo', 'O contorno de cada quadro de um vídeo é redesenhado por círculos, como um flip book. Inclui oito exemplos com música e entrada de câmera ao vivo.'),
        ('3D', 'Carregue um modelo 3D (OBJ, STL, GLB, glTF, VRM, FBX, PMX, PMD…) e desenhe-o com séries de Fourier em x, y e z. Modelos com ossos podem se mover. Inclui cinco exemplos, um deles um boneco que se move.'),
    ],
    img_tips_h='Dicas para converter melhor as imagens',
    img_tips=[
        'Imagens com fundo liso e contornos nítidos dão os melhores resultados.',
        'Se aparecerem linhas demais e bagunçadas, aumente o “Limiar de bordas” ou diminua o “Número de linhas” (modo Detalhado).',
        'Depois de mudar um ajuste, toque em “Refazer com estes ajustes” para processar a mesma imagem de novo. Com “Número de linhas: 1”, tudo vira um único traço.',
    ],
    open_h='Linhas que não se fecham também funcionam',
    open_p='Uma série de Fourier supõe que a forma volta ao ponto de partida, então uma linha aberta normalmente seria ligada por um segmento reto e ondularia ali (o fenômeno de Gibbs). O FouriTre trata a linha aberta como um caminho de ida e volta e para de desenhar no fim, então a linha aberta volta exatamente como você a desenhou.',
    video_h='Transforme um vídeo em epiciclos',
    video=[
        'No modo <b>Vídeo</b>, escolha um exemplo ou um arquivo de vídeo, ou ligue a câmera. O contorno de cada quadro é detectado, os contornos são unidos numa única linha e essa linha passa pela transformada de Fourier. Na reprodução, cada quadro é redesenhado por uma cadeia de círculos.',
        'Você pode <b>mudar o número de círculos durante a reprodução</b>: com poucos círculos tudo se derrete em manchas arredondadas; com muitos, o movimento original aparece. A barra de baixo permite pausar e avançar.',
    ],
    video_tips=[
        'Vídeos simples e com bastante contraste (silhuetas, animação, desenhos de linha) dão os resultados mais limpos.',
        'No modo Detalhado você ajusta os quadros por segundo, a duração usada (até 60 s), o limiar de bordas, os pontos por quadro e a velocidade.',
        '<b>Exemplos</b>: um palco, um cão e um gato ao pôr do sol, um aquário, fogos de artifício, um desfile, um relógio de brinquedo, uma grande onda, e uma bola com uma estrela. Cada um tem sua própria música.',
        '<b>Câmera</b>: os círculos redesenham ao vivo o que a câmera vê. Os botões de baixo param a câmera ou trocam entre a frontal e a traseira.',
        'Ao exportar em WebM, o som do vídeo ou a música do exemplo é mantido.',
        'Os vídeos e as imagens da câmera são processados no seu dispositivo e nunca são enviados. Vídeos longos ou grandes demoram um pouco mais, mas dá para começar a assistir enquanto o resto é preparado.',
    ],
    m3d_h='Desenhe modelos 3D com séries de Fourier',
    m3d=[
        'No modo <b>3D</b>, o modelo é cortado em fatias (curvas de nível) ou suas arestas vivas são selecionadas, e essas linhas são unidas num único caminho 3D. As séries de Fourier em x, y e z transformam cada par de termos numa <b>elipse no espaço 3D</b>, e a cadeia de elipses desenha o modelo.',
        'Arraste para girar, use a roda ou faça pinça para dar zoom e clique duas vezes para voltar à vista inicial. Há quinze exemplos com movimento: quatro personagens, um gato tricolor, um tubarão-baleia, um dragão, um buquê, uma roda-gigante, um trem a vapor, um castelo, planetas, uma rosquinha, um nó e poliedros.',
    ],
    m3d_tips=[
        'Formatos: OBJ, STL (binário / ASCII), GLB, glTF, VRM, FBX e modelos do MMD (PMX / PMD). Você pode escolher o modelo junto com as texturas, .mtl ou .bin, ou um único ZIP com tudo. GLB comprimido (por exemplo, com Draco) não é suportado; exporte sem compressão.',
        'Formas arredondadas ficam bem com “Fatias”, e formas angulosas com “Arestas vivas” (modo Detalhado). Você também pode mudar o número de fatias.',
        'Os modelos que você escolhe são processados no seu dispositivo e nunca são enviados.',
        'Os quatro personagens de exemplo são <a href="https://github.com/madjin/vrm-samples" rel="noopener">modelos de amostra oficiais do VRoid Studio</a> (CC0). Ao escolher um, cerca de 7–10 MB são baixados do GitHub; depois o navegador o guarda.',
    ],
    settings_h='Ajustes dos círculos',
    settings=[
        ('Círculos (1–2000)', 'Quantos componentes de frequência usar. Menos dá uma forma mais simples e redonda; mais chega perto do original. Mude com o controle, os botões − / + ou as teclas ↑ ↓.'),
        ('Crescer a partir de 1 círculo', 'Começa com um único círculo e vai acrescentando outros, para você ver a forma convergir.'),
        ('Tempo de desenho (0,5–30 s)', 'Segundos para desenhar uma volta completa. A velocidade é a mesma em telas de 60 Hz e de 120 Hz.'),
        ('Espessura (Detalhado)', 'Espessura da linha traçada.'),
        ('Cores (Detalhado)', 'Mude as cores da linha, dos círculos, do fundo e do padrão. O fundo pode ser grade, pontos ou nada, e o espaçamento do padrão é ajustável.'),
    ],
    effects_h='Efeitos',
    effects=[
        ('Arco-íris', 'Desenha a linha com as cores do arco-íris.'),
        ('Brilhos', 'Partículas brilhantes saem da ponta da caneta.'),
        ('Espelho', 'Desenha também o reflexo em relação a um eixo. Você pode mudar o ângulo e a posição do espelho e mostrar ou esconder o eixo.'),
        ('Mostrar círculos (Detalhado)', 'Mostra ou esconde os círculos giratórios.'),
        ('Repetir (Detalhado)', 'Redesenha a mesma forma várias vezes, em vez de deixar a linha pronta.'),
        ('Juntos (Detalhado)', 'Com vários contornos, todos terminam ao mesmo tempo. Desligado, os contornos menores terminam antes.'),
    ],
    edit_h='Edição (modo Detalhado)',
    edit=[
        '<b>Mover</b>: ative e arraste perto de uma figura para movê-la.',
        '<b>Copiar / Colar</b>: ative Copiar e clique numa figura; depois toque em Colar para adicionar uma cópia levemente deslocada.',
        '<b>Tocar para apagar</b>: ative e clique para apagar a figura mais próxima. “Limpar tudo” apaga tudo (dá para desfazer).',
        '<b>Desfazer / Refazer</b>: até 40 passos. No celular, os botões ficam na barra de baixo.',
        '<b>Salvar / Abrir projeto</b>: salve suas linhas e ajustes num arquivo e continue depois.',
    ],
    keys_h='Atalhos de teclado',
    keys=[(K_SPACE, 'Tocar / pausar'), (K_R, 'Reiniciar'), (K_UPDN, 'Mais / menos círculos'), (K_UNDO, 'Desfazer'), (K_REDO, 'Refazer'), (K_CP, 'Copiar a última figura / colar (modo Detalhado)'), (K_ESC, 'Fechar uma janela ou os Laboratórios')],
    keys_note='No Mac, use <kbd>⌘</kbd> no lugar de <kbd>Ctrl</kbd>. Enquanto você digita numa caixa de texto, essas teclas funcionam normalmente no texto.',
    export_h='Salvar e exportar', export_intro='Toque em “Exportar” no cabeçalho para escolher o formato e o nome do arquivo.',
    export=[
        '<b>PNG / JPEG</b>: salva a tela atual como imagem.',
        '<b>PNG (transparente)</b>: imagem com fundo transparente, útil para edição de vídeo e design.',
        '<b>Vídeo (WebM)</b>: grava a animação desde o início.',
        '<b>GIF animado</b>: um GIF em loop que toca em qualquer lugar, como redes sociais ou apresentações.',
        '<b>Dados do projeto (JSON)</b>: salva suas linhas e ajustes. Abra depois com “Abrir projeto” para continuar editando.',
    ],
    labs_h='Laboratórios: Fourier na tecnologia do dia a dia',
    labs_intro='Abra os Laboratórios pelo painel para experimentar, na prática, como a ideia de “manter o grande e descartar o pequeno” torna possível a compressão que você usa todos os dias. Tudo roda no seu navegador.',
    labs_cards=[
        ('Compressão de imagem (JPEG)', 'Divide uma imagem em blocos de 8×8 e decompõe cada um em “ingredientes” de frequência (a DCT). Baixe a qualidade e veja os blocos aparecerem, junto com o tamanho estimado e uma nota de qualidade. Também dá para manter só as frequências mais fortes da imagem inteira e ver o espectro.'),
        ('Compressão de áudio (MP3)', 'Corta um som em pedaços curtos e aplica Fourier a cada um. Mantenha só alguns componentes fortes ou experimente uma compressão simplificada no estilo MP3 pela taxa de bits, e compare o som original e o processado com espectrogramas. Use a música de exemplo ou seu próprio arquivo de áudio.'),
        ('Mais análise de frequência · Extra', 'Um sinal visto de quatro jeitos: a transformada de Fourier, a transformada de Fourier de tempo curto, a transformada wavelet e a transformada de Laplace. Um extra para ver no que cada método é bom.'),
    ],
    labs_note='O laboratório de MP3 é uma recriação simplificada para aprender, não um codificador MP3 de verdade. Cada laboratório também tem as visualizações Simples e Detalhado.',
    mobile_h='No celular e no tablet',
    mobile=[
        'No celular, o painel de ajustes fica escondido para a tela de desenho ocupar todo o espaço. Toque no <b>botão de ajustes no canto superior direito</b> e o painel sobe por baixo. Ao tocar na tela de desenho ele fecha, para você começar a desenhar na hora.',
        'Tocar, reiniciar, desfazer e refazer ficam na barra de baixo. Deslize um dedo para desenhar; para detalhes finos, um tablet com caneta é o ideal.',
    ],
    mobile_alt='O FouriTre num smartphone com o painel de ajustes aberto',
    math_h='Como funciona a transformada de Fourier',
    m1_h='1. Transformar a linha em números complexos',
    m1='A linha é reamostrada em N pontos igualmente espaçados. Tratando cada ponto (x, y) como o número complexo <b>z = x + iy</b>, a linha vira a sequência z[0], z[1], …, z[N−1].',
    m2_h='2. Separar em frequências com a transformada discreta de Fourier',
    m2='Cada X[k] obtido é um círculo, definido por três propriedades (o FouriTre calcula com a transformada rápida de Fourier, FFT):',
    m2_table=[('Amplitude |X[k]|', 'O raio do círculo'), ('Frequência k', 'Quantas voltas dá por ciclo (negativa significa girar ao contrário)'), ('Fase arg X[k]', 'O ângulo de partida')],
    m3_h='3. Encadear os círculos para redesenhar a linha',
    m3='Coloque o centro de cada círculo na ponta do anterior, do maior raio para o menor, e a ponta do último desenha z(t). Esses são os <b>epiciclos</b>. Os componentes grandes são os que mais definem a forma, então poucos círculos já mostram o contorno geral, e mais círculos acrescentam detalhes. A <b>compressão JPEG e MP3</b> se baseia na mesma ideia de descartar os componentes de frequência menos importantes.',
    m3_note='Os epiciclos foram usados pela primeira vez na astronomia da Grécia antiga para explicar o movimento dos planetas. Do ponto de vista das séries de Fourier, com círculos suficientes é possível descrever qualquer trajetória periódica.',
    faq_h='Perguntas frequentes',
    faq=[
        ('O FouriTre é gratuito?', 'Sim. Não é preciso cadastro nem instalação: basta abrir no navegador.'),
        ('Meus desenhos, imagens, vídeos ou modelos são enviados para um servidor?', 'Não. A transformada de Fourier, a detecção de bordas, a análise de vídeo, o processamento 3D e os Laboratórios rodam no seu navegador, e seus arquivos nunca são enviados para um servidor.'),
        ('O que muda quando aumento o número de círculos?', 'O número de círculos é o número de componentes de frequência. Com poucos, a forma fica redonda e borrada; com mais, cantos e detalhes ficam iguais ao original. Dá para usar até 2000.'),
        ('Quais formatos de vídeo e 3D posso usar?', 'Qualquer vídeo que o navegador consiga tocar, inclusive os do iPhone (MOV). Para vídeos HEVC (“Alta eficiência”), use o Safari ou ajuste Ajustes › Câmera › Formatos para “Mais compatível”. Para modelos 3D: OBJ, STL, GLB, glTF, VRM, FBX, PMX e PMD (também em ZIP; sem compressão Draco).'),
        ('Funciona no celular?', 'Sim. Desenhe na tela com o dedo e abra o painel de ajustes pelo botão no canto superior direito.'),
        ('Posso salvar minha animação?', 'Pelo menu Exportar você salva imagens PNG, PNG transparente e JPEG, um vídeo WebM, um GIF animado e um projeto JSON que pode ser editado de novo depois.'),
    ],
    end_h='Experimente agora', end_p='Um único traço basta para a transformada de Fourier fazer sentido.', end_cta='Abrir o FouriTre →',
)

T['zh'] = dict(
    skip='跳到正文',
    cap_qs='一笔画出线条，旋转的圆就会把它重新画出来。减少圆的数量，形状会变圆。',
    cap_img='从图片中找到轮廓，再用本轮描出来（内置的傅里叶肖像）。',
    cap_text='把文字“Fourier ♥”转换成轮廓。',
    cap_fx='镜像 + 彩虹 + 闪光。',
    cap_conv='从 1 个开始增加：圆越多，越接近原来的猫。',
    cap_video='示例视频被逐帧重新画出，并在播放中改变圆的数量。',
    cap_3d='用三维傅里叶级数画出的纽结。圆变成了空间中的椭圆。',
    cap_lab='图像实验室：先降低 JPEG 画质，再只保留整张图片中最强的频率。',
    title='FouriTre 使用指南 | 用傅里叶变换和本轮画图、视频和 3D 模型',
    description='FouriTre 是一款免费的网页应用，用傅里叶变换把手绘线条、图片、文字、视频和 3D 模型变成一串旋转的圆（本轮）重新画出来。本指南介绍全部功能、体验 JPEG 和 MP3 压缩的实验室，以及离散傅里叶变换（DFT）的原理。',
    ogtitle='FouriTre 使用指南 | 傅里叶变换本轮绘图工具',
    ogdesc='介绍免费网页应用 FouriTre 的用法：用旋转的圆重新画出你的线条、视频和 3D 模型，并讲解背后的傅里叶变换原理。',
    ld_headline='FouriTre 使用指南', ld_crumb='使用指南',
    ld_about=['傅里叶变换', '离散傅里叶变换', '本轮', 'JPEG', '小波'],
    nav_start='快速上手', nav_labs='实验室', nav_math='原理', nav_open='打开应用',
    eyebrow='How to use FouriTre',
    h1='用旋转的圆，<br>把一切重新画出来。',
    lead='<b>FouriTre</b> 会对手绘线条、图片、文字、<b>视频</b>和 <b>3D 模型</b>进行<b>傅里叶变换</b>，再用一串旋转的圆（<b>本轮</b>）重新画出来。本指南介绍全部功能和背后的数学原理。',
    cta='马上开始画 →',
    badges=['免费', '无需注册和安装', '电脑 / 手机 / 平板', '支持 5 种语言'],
    hero_alt='FouriTre 用彩色的本轮重新画出傅里叶肖像的轮廓',
    toc_title='目录',
    toc=['FouriTre 是什么', '三步上手', '简单与详细', '六种输入模式', '视频', '3D 模型', '圆的设置', '效果', '编辑', '保存与导出', '体验实验室', '在手机和平板上使用', '傅里叶变换的原理', '常见问题'],
    what_h='FouriTre 是什么？',
    what=[
        '任何一条闭合曲线，都可以看成一串以不同速度旋转的圆的末端所描出的轨迹。这就是<b>傅里叶级数</b>的思想，而 FouriTre 是一个让你亲眼看到、亲手体验这一思想的可视化工具。',
        '在画布上画一笔，它会通过<b>离散傅里叶变换（DFT）</b>被分解成各个频率分量。每个分量对应一个圆，把圆按从大到小首尾相连，最后一个圆的末端就会重新描出你的线条。圆少时形状又圆又模糊，圆越多细节越清晰，一切都是实时的。',
        '它也能处理视频和 3D 模型，在<b>体验实验室</b>里还能亲手试试同样的思想如何用于 JPEG 和 MP3 压缩。既可以用作傅里叶变换的教具，也可以用来制作有趣的动画。',
    ],
    qs_h='三步上手',
    qs_steps=[
        ('打开应用', '在浏览器中打开 <a href="/?lang=zh">fouritre.vercel.app</a>，默认是“手绘”模式。'),
        ('画一笔', '用鼠标或手指拖动后松开，旋转的圆就会出现，并重新画出你的线条。'),
        ('改变圆的数量', '拖动面板中的“圆的数量”滑块（手机上点右上角的设置按钮）。满意后，用“导出”保存。'),
    ],
    qs_note='提示：不想自己画？在“示例”里选择爱心或星星，或者点击屏幕下方的“随机”。',
    ui_h='简单与详细',
    ui=[
        '左上角可以在两种显示之间切换。<b>简单</b>只显示必需的内容：画什么、圆的数量、绘制时间和三种效果。默认就是这种显示，不用看说明也能马上开始。',
        '<b>详细</b>会显示全部设置：防抖和平滑、边缘阈值、颜色和背景、更多效果、移动 / 复制 / 删除工具、保存作品，以及视频和 3D 的细节设置。你的选择会被记住。',
    ],
    modes_h='六种输入模式', modes_intro='在“画什么？”中选择要变成本轮的内容。',
    modes_cards=[
        ('手绘', '用鼠标或手指自由绘画。在“详细”中，“防抖”可以减少手抖，“平滑”会把画好的线条修圆。'),
        ('图片', '载入照片或插图，自动找到轮廓并转换成线条。可以用内置的傅里叶肖像试试。在“详细”中可以调整边缘阈值和线条数量。'),
        ('文字', '描出文字或表情符号的轮廓。支持多行，也可以载入自己的字体文件（TTF / OTF / WOFF）。'),
        ('示例', '一键调出星星、爱心、无穷、π、蝴蝶、方波、猫、螺旋、DNA 和傅里叶肖像。'),
        ('视频', '找出视频每一帧的轮廓，用一串圆重新画出来，就像翻页动画。附带 8 个配有音乐的示例，也可以使用摄像头。'),
        ('3D', '载入 3D 模型（OBJ、STL、GLB、glTF、VRM、FBX、PMX、PMD 等），用 x、y、z 三个方向的傅里叶级数画出来。带骨骼的模型可以动起来。附带 5 个示例，其中一个是会动的人偶。'),
    ],
    img_tips_h='让图片转换效果更好的技巧',
    img_tips=[
        '背景单一、轮廓清晰的图片效果最好。',
        '线条太多太乱时，可以调高“边缘阈值”或减少“线条数量”（“详细”显示）。',
        '修改设置后，点击“用此设置重新生成”即可重新处理同一张图片。线条数量设为 1 时，所有内容会连成一笔。',
    ],
    open_h='首尾不相连的线也没关系',
    open_p='傅里叶级数假定图形会回到起点，所以如果直接变换一条不闭合的线，两端会被一条直线连起来，并在那里出现波纹（吉布斯现象）。FouriTre 把不闭合的线当作“去了再回来”的路径来计算，并在终点停止绘制，因此会按你画的样子还原这条开放的线。',
    video_h='把视频变成本轮',
    video=[
        '在<b>视频</b>模式中选择示例或视频文件（也可以打开摄像头），就会找出每一帧的轮廓，把它们连成一条线，再进行傅里叶变换。播放时，每一帧都由一串圆重新画出来。',
        '<b>可以一边播放一边改变圆的数量</b>：圆少时一切都融化成圆滚滚的一团，圆多时原来的动作就会浮现出来。下方的进度条可以暂停和拖动。',
    ],
    video_tips=[
        '剪影、动画、线稿等简单、对比强烈的视频效果最好。',
        '在“详细”中可以调整每秒帧数、使用时长（最长 60 秒）、边缘阈值、每帧点数和播放速度。',
        '<b>示例</b>：舞台、柴犬和猫、水族馆、烟花、游行、机关钟、海浪与富士山、球和星星，共 8 个，各有自己的音乐。',
        '<b>摄像头</b>：用圆实时重画摄像头拍到的画面。下方的按钮可以关闭摄像头，或切换前后摄像头。',
        '导出 WebM 时会保留视频的声音或示例的音乐。',
        '视频和摄像头画面只在你的设备上处理，不会被上传。较长或较大的视频需要多一点时间，不过可以边准备边观看。',
    ],
    m3d_h='用傅里叶级数画 3D 模型',
    m3d=[
        '在 <b>3D</b> 模式中，模型会被切成薄片（等高线），或者挑出其中锐利的边，再连成一条 3D 线。x、y、z 各自的傅里叶级数把每一对项变成<b>3D 空间中的椭圆</b>，一串椭圆画出整个模型。',
        '拖动可以旋转，滚轮或双指捏合可以缩放，双击可以恢复视角。附带 15 个会动的示例：4 个角色、三花猫、鲸鲨、龙、花束、摩天轮、蒸汽火车、城堡、行星、甜甜圈、纽结和多面体。',
    ],
    m3d_tips=[
        '支持格式：OBJ、STL（二进制 / ASCII）、GLB、glTF、VRM、FBX 以及 MMD 模型（PMX / PMD）。可以把模型和贴图、.mtl、.bin 一起选择，也可以选择打包好的一个 ZIP。不支持经 Draco 等压缩的 GLB，请以不压缩方式导出。',
        '圆润的形状适合“切片”，棱角分明的形状适合“锐利的边”（“详细”显示）。切片数量也可以调整。',
        '你选择的模型只在你的设备上处理，不会被上传。',
        '示例中的 4 个角色是 <a href="https://github.com/madjin/vrm-samples" rel="noopener">VRoid Studio 官方示例模型</a>（CC0）。选择后会从 GitHub 下载约 7–10 MB，之后由浏览器保存。',
    ],
    settings_h='圆的设置',
    settings=[
        ('圆的数量（1–2000）', '使用的频率分量个数。越少形状越简单、越圆；越多越接近原来的线条。可以用滑块、− / + 按钮或 ↑ ↓ 键调整。'),
        ('从 1 个开始增加', '从 1 个圆开始逐渐增加，让你看到形状一点点接近原样。'),
        ('绘制时间（0.5–30 秒）', '画完一整圈所需的秒数。无论屏幕是 60Hz 还是 120Hz，速度都一样。'),
        ('线宽（详细）', '描线的粗细。'),
        ('颜色（详细）', '可以修改线条、圆、背景和图案的颜色。背景可选网格、圆点或无，图案间距也可以调整。'),
    ],
    effects_h='效果',
    effects=[
        ('彩虹', '用彩虹色画出线条。'),
        ('闪光', '笔尖会飞出闪亮的粒子。'),
        ('镜像', '同时画出关于某条轴对称的线条。可以调整镜面的角度和位置，也可以显示或隐藏轴。'),
        ('显示圆（详细）', '显示或隐藏旋转的圆。'),
        ('循环（详细）', '不保留画完的线条，而是反复画同一个图形。'),
        ('同步绘制（详细）', '有多个轮廓时，让它们同时画完。关闭时，越小的轮廓越早画完。'),
    ],
    edit_h='编辑（“详细”显示）',
    edit=[
        '<b>移动</b>：打开后在图形附近拖动，就能移动该图形。',
        '<b>复制 / 粘贴</b>：打开“复制”后点击图形，再点击“粘贴”，就会稍微错开位置贴上一份。',
        '<b>点选删除</b>：打开后点击，会删除离点击位置最近的图形。“全部清除”会删除所有内容（可以撤销）。',
        '<b>撤销 / 重做</b>：最多可追溯 40 步。手机上的按钮在屏幕下方的工具栏里。',
        '<b>保存 / 打开作品</b>：把线条和设置保存为文件，之后可以继续编辑。',
    ],
    keys_h='键盘快捷键',
    keys=[(K_SPACE, '播放 / 暂停'), (K_R, '重新开始'), (K_UPDN, '增加 / 减少圆'), (K_UNDO, '撤销'), (K_REDO, '重做'), (K_CP, '复制最后一个图形 / 粘贴（“详细”显示）'), (K_ESC, '关闭对话框或体验实验室')],
    keys_note='在 Mac 上请用 <kbd>⌘</kbd> 代替 <kbd>Ctrl</kbd>。在文本框中输入时，这些按键会像平常一样作用于文字。',
    export_h='保存与导出', export_intro='点击顶部的“导出”，选择格式和文件名后保存。',
    export=[
        '<b>PNG / JPEG</b>：把当前画布保存为图片。',
        '<b>PNG（透明背景）</b>：背景透明的图片，适合用作视频剪辑或设计素材。',
        '<b>视频（WebM）</b>：从头录制整个动画。',
        '<b>GIF 动画</b>：循环播放的 GIF，可以在社交网络或幻灯片等任何地方播放。',
        '<b>作品数据（JSON）</b>：保存线条和设置。之后用“打开作品”载入，就能继续编辑。',
    ],
    labs_h='体验实验室：身边技术中的傅里叶',
    labs_intro='从面板打开“体验实验室”，亲手试试“保留大的成分、舍弃小的成分”这一思想如何支撑我们每天都在用的压缩技术。一切都在浏览器中运行。',
    labs_cards=[
        ('图像压缩（JPEG）', '把图片分成 8×8 的小块，再把每一块分解成频率“成分”（DCT）。降低画质，就能看到方块逐渐出现，同时显示估计的文件大小和画质分数。还可以只保留整张图片中最强的频率，并查看它的频谱。'),
        ('声音压缩（MP3）', '把声音切成很短的片段，对每一段做傅里叶变换。可以只保留少数强的成分，或按比特率试试简化版的 MP3 式压缩，并用频谱图对比原声和处理后的声音。可以用示例曲子，也可以用自己的音频文件。'),
        ('更多频率分析 · 彩蛋', '用傅里叶变换、短时傅里叶变换、小波变换和拉普拉斯变换四种方式观察同一个信号，看看每种方法擅长什么。这是一个附赠的小角落。'),
    ],
    labs_note='声音实验室是为学习而简化的再现，并不是真正的 MP3 编码器。每个实验室也都有“简单”和“详细”两种显示。',
    mobile_h='在手机和平板上使用',
    mobile=[
        '在手机上，为了让画布占满屏幕，设置面板默认是隐藏的。点击<b>右上角的设置按钮</b>，面板会从下方滑出。触碰画布时面板会自动关闭，可以马上开始画。',
        '播放、重新开始、撤销和重做都在屏幕下方的工具栏里。用一根手指滑动即可画线；想画精细的线条，推荐使用平板和触控笔。',
    ],
    mobile_alt='在智能手机上打开 FouriTre 设置面板的画面',
    math_h='傅里叶变换的原理',
    m1_h='1. 把线条变成一串复数',
    m1='先把线条按等间距重新取样成 N 个点。把每个点的坐标 (x, y) 看作复数 <b>z = x + iy</b>，线条就变成了复数序列 z[0], z[1], …, z[N−1]。',
    m2_h='2. 用离散傅里叶变换分解成频率',
    m2='得到的每个 X[k] 对应一个圆，由以下三个属性决定（FouriTre 使用快速傅里叶变换 FFT 来计算）：',
    m2_table=[('振幅 |X[k]|', '圆的半径'), ('频率 k', '每个周期转几圈（负数表示反向旋转）'), ('相位 arg X[k]', '开始旋转时的角度')],
    m3_h='3. 把圆连起来重新画线',
    m3='按半径从大到小，把每个圆的圆心放在前一个圆的末端，最后一个圆的末端就会画出 z(t)。这就是<b>本轮</b>（周转圆）。半径越大的分量对形状影响越大，所以只用几个圆就能看出大致轮廓，圆越多细节越丰富。<b>JPEG 和 MP3 压缩</b>也基于同样的思想：舍弃影响较小的频率分量。',
    m3_note='本轮最早是古希腊天文学为了解释行星运动而提出的。从傅里叶级数的角度看，只要叠加足够多的圆，就能表示任何周期性的轨迹。',
    faq_h='常见问题',
    faq=[
        ('FouriTre 是免费的吗？', '是的，完全免费。无需注册或安装，用浏览器打开即可使用。'),
        ('我的画、图片、视频或模型会上传到服务器吗？', '不会。傅里叶变换、边缘检测、视频分析、3D 处理和体验实验室都在你的浏览器中完成，文件不会被发送到服务器。'),
        ('增加圆的数量会有什么变化？', '圆的数量就是使用的频率分量个数。圆少时形状又圆又模糊；圆越多，棱角和细节越接近原样。最多可以使用 2000 个。'),
        ('可以使用哪些视频和 3D 格式？', '视频可以使用浏览器能播放的格式，包括 iPhone 拍摄的 MOV。iPhone“高效”（HEVC）视频打不开时，请用 Safari 打开，或在“设置 > 相机 > 格式”中选择“兼容性最佳”。3D 模型支持 OBJ、STL、GLB、glTF、VRM、FBX、PMX、PMD（也可用 ZIP，不支持 Draco 压缩）。'),
        ('手机上能用吗？', '可以。用手指在画布上画即可，设置可以通过右上角的按钮打开面板进行修改。'),
        ('可以保存做好的动画吗？', '在“导出”中可以保存 PNG、透明 PNG、JPEG 图片，WebM 视频，GIF 动画，以及之后可以再次编辑的 JSON 作品数据。'),
    ],
    end_h='马上来试试吧', end_p='只要画一笔，傅里叶变换就会变得亲切起来。', end_cta='打开 FouriTre →',
)


# ---------- additions for the latest version (Laplace drawing, circle groups, effects, colours, labs)
def _upd(code, ui1, text_card, video_add, video_tip_add, m3d_tip, settings_add, colors, effects_add, edit_h, edit0, labs_cards, labs_note, faq_add):
    t = T[code]
    t['ui'][1] = ui1
    t['modes_cards'][2] = (t['modes_cards'][2][0], text_card)
    t['video'].append(video_add)
    t['video_tips'].append(video_tip_add)
    t['m3d_tips'][1] = m3d_tip
    t['settings'][4] = colors
    t['settings'][2:2] = settings_add
    t['effects'][3:3] = effects_add
    t['edit_h'] = edit_h
    t['edit'][0] = edit0
    t['labs_cards'] = labs_cards
    t['labs_note'] = labs_note
    t['faq'].insert(3, faq_add)


_upd('ja',
     '<b>くわしく</b>にすると、手ブレ補正やなめらかさ、輪郭の感度、色と透明度、追加のエフェクト、作品の保存、動画や3Dの細かい設定まですべて表示されます。元に戻す・移動・コピー・削除などの編集ツールは、どちらの表示でも画面上のバーにあります。選んだ表示は次回も覚えています。',
     '文字や絵文字の輪郭をなぞります。1文字ごとに別々の円の連鎖（円群）で描くか、輪郭ごと、または1本につなげて描くかを選べます。複数行や手持ちのフォント（TTF / OTF / WOFF）にも対応。',
     '動画は部分ごとに<b>いくつもの円群</b>に分けて描きます（数は変更できます）。元の動画の<b>音声が再生に合わせて流れ</b>、線の色は映像からとり、背景は映像の色に合わせて変わる「アンビエント」、元の映像をうっすら見せる表示、テーマ色から選べます。',
     '音が出ないときは画面をタップしてください（ブラウザの自動再生の制限のためです）。画面下のバーで消音もできます。',
     '丸い形は「輪切り」、角ばった形は「とがった辺」が向いています。輪切りの方向（上下・左右・前後）や、3方向に切る「格子」も選べます。円群の数を増やすと、部分ごとに別の楕円の連鎖で描きます。',
     [('描き方：フーリエ / ラプラス', '<b>フーリエ</b>は一定の速さで回る円、<b>ラプラス</b>は回りながら伸び縮みする「らせんの円」で描きます。ラプラスは各成分の位置を s平面の図で表示します。'),
      ('円群（グループ）', '画像・文字・動画・3Dは、形をいくつかのまとまりに分け、それぞれを別の円の連鎖で同時に描きます。')],
     ('色', '代表的な色をワンクリックで選べるパレットと、細かく選べるカラーピッカー、<b>透明度</b>を用意。線・円・背景・模様の色を変えられ、配色テーマ（夜・黒板・紙・ネオン・海・夕焼け）でまとめて変えることもできます。'),
     [('光彩', '線がぼんやり光ります。'), ('万華鏡', '中心のまわりに回転させたコピーを描きます。分割数を変えられます。'), ('彗星', 'ペン先に光る頭がつきます。'),
      ('残像', '動いた跡がしばらく残ります。'), ('星空', '背景に星をまたたかせます。'), ('筆圧', '線の太さを書き始めと終わりで細くします。')],
     '編集（上のバー）',
     '<b>移動</b>：画面上のバーでオンにして、形の近くをドラッグすると動かせます。',
     [('画像の圧縮', '色の変換（YCbCr・クロマサブサンプリング）→ DCT → 量子化 → 符号化（ジグザグ・ランレングス・ハフマン）を1ステップずつ体験。8×8 のマスの中身や量子化テーブル、推定サイズ・bpp・PSNR を見ながら、画像全体の2次元フーリエ変換（ローパス・ハイパス）も試せます。'),
      ('音とフィルタ', 'ローパス・ハイパス・バンドパス・ノッチなどのフィルタを、カットオフ周波数や Q を動かしながら聞き比べ（グラフを直接ドラッグも可）。サンプリング周波数とビット数を下げてエイリアシングや量子化ノイズを聞き、MP3 風の圧縮も試せます。'),
      ('周波数解析・おまけ', 'フーリエ変換（窓関数・スペクトル漏れ・周波数分解能）、短時間フーリエ変換（窓の長さと不確定性）、ウェーブレット変換、ラプラス変換（s平面・極・収束領域・安定性）を、同じ信号で見比べます。')],
     '各ラボは、ステップごとの説明・用語集・ワンタップで試せる「やってみよう」つき。音のラボの圧縮は学習用に簡略化した再現で、本物の MP3 エンコーダーではありません。',
     ('フーリエとラプラスの描き方はどう違いますか？', 'フーリエは一定の大きさで回る円だけで描きます。ラプラスは各円が回りながら大きくなったり小さくなったりできるので、同じ円の数でも元の形に近づきやすくなります。'))

_upd('en',
     '<b>Detailed</b> shows every setting: stabilizer and smoothing, edge threshold, colors and opacity, extra effects, saving projects, and the fine settings for video and 3D. Editing tools (undo, move, copy, delete) live in the top bar in both views. Your choice is remembered next time.',
     'Trace the outline of text or emoji. Draw each character with its own chain of circles (a circle group), one per outline, or join everything into one line. Multiple lines work, and you can load your own font file (TTF / OTF / WOFF).',
     'A video is split into parts, each drawn by its <b>own group of circles</b> (you can change how many). The <b>original sound plays in sync</b>, line colors are taken from the picture, and the background can follow the video’s colors (“ambient”), show the original faintly, or use the theme color.',
     'If there is no sound, tap the screen (browsers block autoplay with sound). You can mute it in the bar at the bottom.',
     'Rounded shapes look good as “Slices”, angular shapes as “Sharp edges”. You can choose the slice direction (top–bottom, left–right, front–back) or a “Lattice” cut in all three directions. More circle groups draw each part with its own chain of ellipses.',
     [('Method: Fourier / Laplace', '<b>Fourier</b> draws with circles spinning at a steady size; <b>Laplace</b> uses “spiral circles” that grow or shrink as they spin. With Laplace, an s-plane chart shows where each component sits.'),
      ('Circle groups', 'Images, text, video and 3D are split into several parts, each drawn at the same time by its own chain of circles.')],
     ('Colors', 'A palette of common colors you can pick in one click, a fine color picker and <b>opacity</b>. Change the line, circle, background and pattern colors, or switch everything at once with a theme (Night, Chalkboard, Paper, Neon, Ocean, Sunset).'),
     [('Glow', 'The line glows softly.'), ('Kaleidoscope', 'Draws rotated copies around the center; the number of segments is adjustable.'), ('Comet', 'A bright head follows the pen tip.'),
      ('Afterimage', 'Motion leaves a fading trail.'), ('Starfield', 'Twinkling stars in the background.'), ('Taper', 'The line gets thinner at its start and end.')],
     'Editing (top bar)',
     '<b>Move</b>: turn it on in the top bar and drag near a shape to move it.',
     [('Image compression', 'Step through JPEG: color conversion (YCbCr, chroma subsampling) → DCT → quantization → encoding (zigzag, run-length, Huffman). Look inside an 8×8 tile and the quantization table while watching the estimated size, bpp and PSNR, and try a 2D Fourier transform of the whole image with low-pass and high-pass filters.'),
      ('Sound & filters', 'Hear low-pass, high-pass, band-pass, notch and peaking filters while moving the cut-off frequency and Q (or drag right on the graph). Lower the sample rate and bit depth to hear aliasing and quantization noise, then try an MP3-like compression.'),
      ('Frequency analysis · Bonus', 'Compare the Fourier transform (window functions, leakage, resolution), the short-time Fourier transform (window length and the uncertainty trade-off), the wavelet transform and the Laplace transform (s-plane, poles, region of convergence, stability) on the same signal.')],
     'Every lab has step-by-step explanations, a glossary and one-tap “Try this” presets. The compression in the sound lab is a simplified re-creation for learning, not a real MP3 encoder.',
     ('How is Laplace drawing different from Fourier?', 'Fourier uses only circles that keep the same size. With Laplace each circle can grow or shrink while it spins, so the same number of circles can get closer to the original shape.'))

_upd('es',
     '<b>Detallado</b> muestra todos los ajustes: estabilizador y suavizado, umbral de bordes, colores y opacidad, efectos extra, guardar proyectos y los ajustes finos de vídeo y 3D. Las herramientas de edición (deshacer, mover, copiar, borrar) están en la barra superior en ambas vistas. Tu elección se recuerda la próxima vez.',
     'Traza el contorno de texto o emojis. Dibuja cada carácter con su propia cadena de círculos (un grupo de círculos), uno por contorno, o todo en una sola línea. Admite varias líneas y tu propia fuente (TTF / OTF / WOFF).',
     'El vídeo se divide en partes, cada una dibujada por su <b>propio grupo de círculos</b> (puedes cambiar cuántos). El <b>sonido original suena sincronizado</b>, los colores de las líneas salen de la imagen y el fondo puede seguir los colores del vídeo («ambiente»), mostrar el original tenue o usar el color del tema.',
     'Si no hay sonido, toca la pantalla (los navegadores bloquean la reproducción automática con sonido). Puedes silenciarlo en la barra inferior.',
     'Las formas redondeadas quedan bien con «Cortes» y las angulosas con «Aristas». Puedes elegir la dirección de los cortes (arriba–abajo, izquierda–derecha, delante–detrás) o una «Retícula» en las tres direcciones. Más grupos dibujan cada parte con su propia cadena de elipses.',
     [('Método: Fourier / Laplace', '<b>Fourier</b> dibuja con círculos de tamaño fijo; <b>Laplace</b> usa «círculos en espiral» que crecen o se encogen al girar. Con Laplace, un gráfico del plano s muestra dónde está cada componente.'),
      ('Grupos de círculos', 'Imágenes, texto, vídeo y 3D se dividen en partes, cada una dibujada a la vez por su propia cadena de círculos.')],
     ('Colores', 'Una paleta de colores comunes con un clic, un selector fino y <b>opacidad</b>. Cambia los colores de línea, círculos, fondo y patrón, o todo a la vez con un tema (Noche, Pizarra, Papel, Neón, Océano, Atardecer).'),
     [('Brillo', 'La línea brilla suavemente.'), ('Caleidoscopio', 'Dibuja copias giradas alrededor del centro; el número de segmentos es ajustable.'), ('Cometa', 'Una cabeza brillante sigue a la punta.'),
      ('Estela', 'El movimiento deja un rastro que se desvanece.'), ('Cielo estrellado', 'Estrellas que titilan en el fondo.'), ('Trazo afinado', 'La línea se afina al principio y al final.')],
     'Edición (barra superior)',
     '<b>Mover</b>: actívalo en la barra superior y arrastra cerca de una forma para moverla.',
     [('Compresión de imágenes', 'Recorre JPEG paso a paso: conversión de color (YCbCr, submuestreo de croma) → DCT → cuantización → codificación (zigzag, longitud de serie, Huffman). Mira dentro de un bloque 8×8 y la tabla de cuantización con el tamaño estimado, bpp y PSNR, y prueba Fourier 2D de toda la imagen con filtros paso bajo y paso alto.'),
      ('Sonido y filtros', 'Escucha filtros paso bajo, paso alto, paso banda, rechazo de banda y de pico mientras mueves la frecuencia de corte y Q (o arrastra sobre la gráfica). Baja la frecuencia de muestreo y los bits para oír aliasing y ruido de cuantización, y prueba una compresión tipo MP3.'),
      ('Análisis de frecuencia · Extra', 'Compara la transformada de Fourier (ventanas, fuga, resolución), la de tiempo corto (longitud de ventana e incertidumbre), la de ondículas y la de Laplace (plano s, polos, región de convergencia, estabilidad) con la misma señal.')],
     'Cada laboratorio tiene explicaciones paso a paso, un glosario y ajustes «Prueba esto» con un toque. La compresión del laboratorio de sonido es una recreación simplificada para aprender, no un codificador MP3 real.',
     ('¿En qué se diferencia dibujar con Laplace y con Fourier?', 'Fourier usa solo círculos de tamaño fijo. Con Laplace cada círculo puede crecer o encogerse al girar, así que con el mismo número de círculos se acerca más a la forma original.'))

_upd('pt',
     '<b>Detalhado</b> mostra todos os ajustes: estabilizador e suavização, limiar de bordas, cores e opacidade, efeitos extras, salvar projetos e os ajustes finos de vídeo e 3D. As ferramentas de edição (desfazer, mover, copiar, apagar) ficam na barra superior nos dois modos. Sua escolha é lembrada na próxima vez.',
     'Contorna textos ou emojis. Desenhe cada caractere com sua própria cadeia de círculos (um grupo de círculos), um por contorno, ou tudo em uma única linha. Aceita várias linhas e sua própria fonte (TTF / OTF / WOFF).',
     'O vídeo é dividido em partes, cada uma desenhada pelo seu <b>próprio grupo de círculos</b> (dá para mudar quantos). O <b>som original toca sincronizado</b>, as cores das linhas vêm da imagem e o fundo pode seguir as cores do vídeo (“ambiente”), mostrar o original suave ou usar a cor do tema.',
     'Se não houver som, toque na tela (os navegadores bloqueiam a reprodução automática com som). Você pode silenciar na barra inferior.',
     'Formas arredondadas ficam bem com “Fatias” e angulosas com “Arestas”. Você pode escolher a direção das fatias (cima–baixo, esquerda–direita, frente–trás) ou uma “Grade” nas três direções. Mais grupos desenham cada parte com sua própria cadeia de elipses.',
     [('Método: Fourier / Laplace', '<b>Fourier</b> desenha com círculos de tamanho fixo; <b>Laplace</b> usa “círculos em espiral” que crescem ou encolhem ao girar. Com Laplace, um gráfico do plano s mostra onde fica cada componente.'),
      ('Grupos de círculos', 'Imagens, texto, vídeo e 3D são divididos em partes, cada uma desenhada ao mesmo tempo pela sua própria cadeia de círculos.')],
     ('Cores', 'Uma paleta de cores comuns com um clique, um seletor fino e <b>opacidade</b>. Mude as cores da linha, dos círculos, do fundo e do padrão, ou tudo de uma vez com um tema (Noite, Lousa, Papel, Neon, Oceano, Pôr do sol).'),
     [('Brilho', 'A linha brilha suavemente.'), ('Caleidoscópio', 'Desenha cópias giradas em volta do centro; o número de segmentos é ajustável.'), ('Cometa', 'Uma cabeça brilhante segue a ponta.'),
      ('Rastro', 'O movimento deixa um rastro que some.'), ('Céu estrelado', 'Estrelas piscando no fundo.'), ('Traço afinado', 'A linha afina no começo e no fim.')],
     'Edição (barra superior)',
     '<b>Mover</b>: ative na barra superior e arraste perto de uma forma para movê-la.',
     [('Compressão de imagens', 'Percorra o JPEG passo a passo: conversão de cor (YCbCr, subamostragem de croma) → DCT → quantização → codificação (zigue-zague, comprimento de série, Huffman). Veja dentro de um bloco 8×8 e a tabela de quantização com o tamanho estimado, bpp e PSNR, e experimente Fourier 2D da imagem inteira com filtros passa-baixa e passa-alta.'),
      ('Som e filtros', 'Ouça filtros passa-baixa, passa-alta, passa-faixa, rejeita-faixa e de pico enquanto move a frequência de corte e o Q (ou arraste no gráfico). Reduza a taxa de amostragem e os bits para ouvir aliasing e ruído de quantização, e experimente uma compressão tipo MP3.'),
      ('Análise de frequência · Extra', 'Compare a transformada de Fourier (janelas, vazamento, resolução), a de tempo curto (tamanho da janela e incerteza), a wavelet e a de Laplace (plano s, polos, região de convergência, estabilidade) com o mesmo sinal.')],
     'Cada laboratório tem explicações passo a passo, um glossário e predefinições “Experimente” com um toque. A compressão do laboratório de som é uma recriação simplificada para aprender, não um codificador MP3 real.',
     ('Qual a diferença entre desenhar com Laplace e com Fourier?', 'Fourier usa só círculos de tamanho fixo. Com Laplace cada círculo pode crescer ou encolher ao girar, então com o mesmo número de círculos chega mais perto da forma original.'))

_upd('zh',
     '<b>详细</b>会显示全部设置：防抖与平滑、轮廓灵敏度、颜色与透明度、更多特效、保存作品，以及视频和 3D 的详细设置。撤销、移动、复制、删除等编辑工具在两种显示下都位于画面上方的工具栏。所选显示方式下次会被记住。',
     '描出文字或表情符号的轮廓。可以选择每个字用各自的一串圆（圆组）来画、按轮廓分别画，或连成一条线来画。支持多行文字和自己的字体文件（TTF / OTF / WOFF）。',
     '视频会分成几个部分，每部分由<b>各自的一组圆</b>来画（数量可以修改）。<b>原视频的声音会与播放同步</b>，线条颜色取自画面，背景可以随视频颜色变化（“氛围”）、淡淡显示原画面，或使用主题色。',
     '如果没有声音，请点击一下屏幕（浏览器会阻止带声音的自动播放）。也可以在下方工具栏中静音。',
     '圆润的形状适合“切片”，有棱角的形状适合“尖锐边”。可以选择切片方向（上下、左右、前后），或在三个方向上切的“网格”。增加圆组数量后，每个部分会用各自的一串椭圆来画。',
     [('画法：傅里叶 / 拉普拉斯', '<b>傅里叶</b>用大小不变的旋转圆来画；<b>拉普拉斯</b>用一边旋转一边伸缩的“螺旋圆”来画，并用 s 平面图显示各成分的位置。'),
      ('圆组', '图片、文字、视频和 3D 会被分成几部分，每部分由各自的一串圆同时绘制。')],
     ('颜色', '提供一键选择的常用色板、可精细选择的取色器和<b>透明度</b>。可以修改线条、圆、背景和图案的颜色，也可以用配色主题（夜晚、黑板、纸张、霓虹、海洋、晚霞）一次性切换。'),
     [('光晕', '线条会发出柔和的光。'), ('万花筒', '围绕中心绘制旋转的副本，可以调整分割数。'), ('彗星', '笔尖带着明亮的彗头。'),
      ('残影', '运动轨迹会暂时留下。'), ('星空', '背景中星星闪烁。'), ('笔锋', '线条在开头和结尾变细。')],
     '编辑（上方工具栏）',
     '<b>移动</b>：在上方工具栏中打开，在形状附近拖动即可移动。',
     [('图像压缩', '一步步体验 JPEG：颜色转换（YCbCr、色度抽样）→ DCT → 量化 → 编码（之字形、游程、霍夫曼）。可以查看 8×8 块的内容和量化表，同时观察估计大小、bpp 和 PSNR，还能对整张图做二维傅里叶变换并试试低通和高通滤波。'),
      ('声音与滤波', '一边调整截止频率和 Q（也可以直接在图上拖动），一边试听低通、高通、带通、陷波和峰值滤波器。降低采样频率和位数来听混叠和量化噪声，还能体验类似 MP3 的压缩。'),
      ('频率分析 · 彩蛋', '用同一个信号比较傅里叶变换（窗函数、频谱泄漏、分辨率）、短时傅里叶变换（窗口长度与不确定性）、小波变换和拉普拉斯变换（s 平面、极点、收敛域、稳定性）。')],
     '每个实验室都有分步讲解、术语表和一键体验的“试试看”。声音实验室的压缩是为学习而简化的再现，并不是真正的 MP3 编码器。',
     ('拉普拉斯画法和傅里叶画法有什么不同？', '傅里叶只用大小不变的圆。拉普拉斯中每个圆可以一边旋转一边变大或变小，因此用同样数量的圆就能更接近原来的形状。'))


def _upd2(code, n_title, n_desc, reveal, img_card, img_tip, text_card, video_add, m3d_add, export_h, export_intro, share, faq_n, faq_save, faq_fast):
    t = T[code]
    t['settings'][0] = (n_title, n_desc)
    t['settings'][1] = (t['settings'][1][0], reveal)
    t['modes_cards'][1] = (t['modes_cards'][1][0], img_card)
    t['img_tips'][2] = img_tip
    t['modes_cards'][2] = (t['modes_cards'][2][0], text_card)
    t['video'].append(video_add)
    t['m3d_tips'].append(m3d_add)
    t['export_h'] = export_h
    t['toc'][9] = export_h
    t['export_intro'] = export_intro
    t['export'][0:0] = share
    t['faq'][2] = (t['faq'][2][0], faq_n)
    t['faq'][-1] = (t['faq'][-1][0], faq_save)
    t['faq'].append(faq_fast)


_upd2('ja',
      '円の数（1〜5000）', '使う周波数成分の数です。少ないほど丸くシンプルに、多いほど元の線に近づきます。スライダー、− / + ボタン、↑ ↓ キーで変えられます。',
      '円1個から始めて少しずつ増やし、形が近づいていく様子を見せます。手描き・画像・文字・お手本だけでなく、<b>動画と3D</b>でも使えます。ラプラスの描き方でも動きます。',
      '写真やイラストを読み込むと、輪郭を自動で見つけて線にします。「フーリエの肖像」でも試せます。輪郭の感度や線の本数、白黒を変えると<b>その場で描き直します</b>。',
      '設定を変えると同じ画像がすぐに処理し直されます。線の本数を1にすると全体を一筆書きにします。',
      '文字や<b>絵文字</b>（😀🐱🌸 など）の輪郭をなぞります。絵文字は目や口などの内側の線も拾います。フォントは標準のほか、丸ゴシック・手書き風・ドット文字・筆文字などの<b>無料フォント（Google Fonts）</b>を選べ、手持ちのフォント（TTF / OTF / WOFF）も読み込めます。文字・フォント・大きさを変えるとその場で描き直します。',
      '<b>ラプラスの描き方は動画でも使えます</b>。らせんの計算はバックグラウンドで進み、終わったコマから順に切り替わります。円群は最大96まで増やせ、長い輪郭も分けて描きます。コマ数・長さ・感度・点の数を変えると自動で解析し直します。背景は最初「元の映像」で、元の音声も一緒に流れます。',
      '「面を埋める線」は、モデルの表面全体に点をまんべんなく置き、近い順につないだ一本の線でおおいます。輪切りでは出ない面の広がりも描けます（「輪切りの枚数」で線の密度が変わります）。3Dでもラプラス（伸び縮みする楕円）を選べます。',
      '保存と共有', 'ヘッダーの「保存・共有」から、共有リンクや画像、アニメーション、作品データを作れます。',
      ['<b>共有リンク</b>：絵そのものをリンクの中に入れるので、開いた人の画面で同じ絵が描かれます（サーバーには保存されません）。コピー、スマホの共有メニュー、X・LINE・Facebook・Bluesky・Reddit・メールに対応。',
       '<b>画像 / GIF で共有</b>：画像や GIF を作って、そのままアプリに送れます（直接送れない端末では保存します）。'],
      '円の数は使う周波数成分の数です。少ないと丸くぼやけた形に、増やすと角や細部まで元の線に近づきます。最大5000個まで使えます。',
      '「保存・共有」から、共有リンク、PNG・透過 PNG・JPEG の画像、WebM 動画、GIF アニメ、あとで編集し直せる JSON の作品データを作れます。',
      ('動きが重いときは？', '描画が追いつかないときは、自動で描く細かさ（解像度）を少し下げてなめらかに動かします。円群の数や「ネオン」「残像」などのエフェクトを減らしても軽くなります。'))

_upd2('en',
      'Number of circles (1–5000)', 'How many frequency components are used. Fewer gives a simpler, rounder shape; more brings it closer to the original line. Use the slider, the − / + buttons or the ↑ ↓ keys.',
      'Starts with one circle and adds more step by step, so you can watch the shape converge. Works not only for drawings, images, text and templates but also for <b>video and 3D</b>, and with the Laplace basis too.',
      'Load a photo or drawing and its outlines are found and turned into lines. Try it with “Portrait of Fourier”. Changing the outline sensitivity, the number of lines or black-and-white <b>redraws it right away</b>.',
      'Changing a setting reprocesses the same image immediately. “Number of lines: 1” joins everything into a single stroke.',
      'Traces the outline of text and <b>emoji</b> (😀🐱🌸…); emoji keep their inner lines such as eyes and mouths. Besides the built-in fonts you can pick <b>free fonts (Google Fonts)</b> — rounded, handwritten, pixel, brush and more — or load your own (TTF / OTF / WOFF). Changing the text, font or size redraws it right away.',
      '<b>The Laplace basis works in video too.</b> The spirals are computed in the background and each frame switches over as soon as it is ready. Up to 96 circle groups are available, and long outlines are split as well. Changing the frame rate, length, sensitivity or points re-analyses the video automatically. The background starts as “Original”, with the original sound playing along.',
      '“Surface-filling line” scatters points evenly over the whole surface and joins them nearest-first into one line, so it shows the surface itself rather than slices (“Slices” sets the line density). 3D can also use Laplace (ellipses that grow or shrink).',
      'Saving and sharing', 'Open “Save & share” in the header to make a share link, images, animations or project data.',
      ['<b>Share link</b>: the drawing itself is packed into the link, so it is drawn again on the other person’s screen (nothing is stored on a server). Copy it, use your phone’s share menu, or post to X, LINE, Facebook, Bluesky, Reddit or email.',
       '<b>Share as image / GIF</b>: makes an image or GIF and hands it straight to an app (devices that can’t do this save the file instead).'],
      'The number of circles is the number of frequency components. With few, the shape is round and blurry; with more, corners and details match the original. You can use up to 5000.',
      '“Save & share” makes a share link, PNG, transparent PNG or JPEG images, WebM video, GIF animation, and JSON project data you can edit again later.',
      ('What if it runs slowly?', 'When drawing can’t keep up, FouriTre automatically lowers the rendering resolution a little to keep the motion smooth. Fewer circle groups or turning off effects such as Neon and Afterimage also help.'))

_upd2('es',
      'Número de círculos (1–5000)', 'Cuántas componentes de frecuencia se usan. Con menos, la forma es más simple y redonda; con más, se acerca a la línea original. Usa el deslizador, los botones − / + o las teclas ↑ ↓.',
      'Empieza con un círculo y añade más poco a poco para ver cómo converge la forma. Funciona con dibujos, imágenes, texto y plantillas, y también con <b>vídeo y 3D</b>, incluso con la base de Laplace.',
      'Carga una foto o dibujo y sus contornos se convierten en líneas. Pruébalo con «Retrato de Fourier». Al cambiar la sensibilidad, el número de líneas o el blanco y negro, <b>se redibuja al instante</b>.',
      'Al cambiar un ajuste, la misma imagen se procesa de nuevo enseguida. «Número de líneas: 1» lo une todo en un solo trazo.',
      'Traza el contorno de texto y <b>emojis</b> (😀🐱🌸…); los emojis conservan líneas interiores como ojos y boca. Además de las fuentes del sistema puedes elegir <b>fuentes gratuitas (Google Fonts)</b> —redondeadas, manuscritas, de píxeles, de pincel…— o cargar la tuya (TTF / OTF / WOFF). Al cambiar el texto, la fuente o el tamaño se redibuja al instante.',
      '<b>La base de Laplace también funciona en vídeo.</b> Las espirales se calculan en segundo plano y cada fotograma cambia en cuanto está listo. Hay hasta 96 grupos de círculos y los contornos largos también se dividen. Al cambiar fotogramas por segundo, duración, sensibilidad o puntos, el vídeo se analiza de nuevo automáticamente. El fondo empieza en «Original» y suena el audio original.',
      '«Línea que cubre la superficie» reparte puntos por toda la superficie y los une por cercanía en una sola línea, así se ve la superficie y no solo cortes («Cortes» ajusta la densidad). En 3D también puedes usar Laplace (elipses que crecen o se encogen).',
      'Guardar y compartir', 'Abre «Guardar y compartir» en la cabecera para crear un enlace, imágenes, animaciones o datos del proyecto.',
      ['<b>Enlace para compartir</b>: el dibujo va dentro del enlace, así que se vuelve a dibujar en la pantalla de quien lo abre (no se guarda nada en un servidor). Cópialo, usa el menú de compartir del móvil o publícalo en X, LINE, Facebook, Bluesky, Reddit o por correo.',
       '<b>Compartir imagen / GIF</b>: crea una imagen o un GIF y lo pasa directamente a una app (si el dispositivo no puede, se guarda el archivo).'],
      'El número de círculos es el número de componentes de frecuencia. Con pocos, la forma es redonda y borrosa; con más, las esquinas y los detalles se parecen al original. Puedes usar hasta 5000.',
      '«Guardar y compartir» crea un enlace, imágenes PNG, PNG transparente o JPEG, vídeo WebM, animación GIF y datos del proyecto en JSON para editarlos después.',
      ('¿Y si va lento?', 'Cuando el dibujo no da abasto, FouriTre baja un poco la resolución automáticamente para que el movimiento siga fluido. Usar menos grupos de círculos o quitar efectos como Neón o Estela también ayuda.'))

_upd2('pt',
      'Número de círculos (1–5000)', 'Quantas componentes de frequência são usadas. Com menos, a forma fica mais simples e redonda; com mais, fica perto da linha original. Use o controle deslizante, os botões − / + ou as teclas ↑ ↓.',
      'Começa com um círculo e adiciona outros aos poucos, para ver a forma convergir. Funciona com desenhos, imagens, texto e modelos, e também com <b>vídeo e 3D</b>, inclusive com a base de Laplace.',
      'Carregue uma foto ou desenho e os contornos viram linhas. Experimente com “Retrato de Fourier”. Mudar a sensibilidade, o número de linhas ou o preto e branco <b>redesenha na hora</b>.',
      'Ao mudar um ajuste, a mesma imagem é processada de novo na hora. “Número de linhas: 1” junta tudo em um só traço.',
      'Traça o contorno de texto e <b>emojis</b> (😀🐱🌸…); os emojis mantêm linhas internas como olhos e boca. Além das fontes do sistema, você pode escolher <b>fontes gratuitas (Google Fonts)</b> — arredondadas, manuscritas, pixel, pincel e outras — ou carregar a sua (TTF / OTF / WOFF). Mudar o texto, a fonte ou o tamanho redesenha na hora.',
      '<b>A base de Laplace também funciona em vídeo.</b> As espirais são calculadas em segundo plano e cada quadro troca assim que fica pronto. Há até 96 grupos de círculos, e contornos longos também são divididos. Mudar quadros por segundo, duração, sensibilidade ou pontos reanalisa o vídeo automaticamente. O fundo começa como “Original”, com o som original tocando junto.',
      '“Linha que cobre a superfície” espalha pontos por toda a superfície e os liga por proximidade em uma só linha, mostrando a superfície e não só fatias (“Fatias” ajusta a densidade). No 3D também dá para usar Laplace (elipses que crescem ou encolhem).',
      'Salvar e compartilhar', 'Abra “Salvar e compartilhar” no cabeçalho para criar um link, imagens, animações ou dados do projeto.',
      ['<b>Link para compartilhar</b>: o próprio desenho vai dentro do link, então ele é desenhado de novo na tela de quem abrir (nada fica salvo em servidor). Copie, use o menu de compartilhar do celular ou publique no X, LINE, Facebook, Bluesky, Reddit ou e-mail.',
       '<b>Compartilhar imagem / GIF</b>: cria uma imagem ou GIF e envia direto para um app (se o aparelho não permitir, o arquivo é salvo).'],
      'O número de círculos é o número de componentes de frequência. Com poucos, a forma fica redonda e borrada; com mais, cantos e detalhes ficam iguais ao original. Dá para usar até 5000.',
      '“Salvar e compartilhar” cria um link, imagens PNG, PNG transparente ou JPEG, vídeo WebM, animação GIF e dados do projeto em JSON para editar depois.',
      ('E se ficar lento?', 'Quando o desenho não acompanha, o FouriTre reduz um pouco a resolução automaticamente para manter o movimento suave. Usar menos grupos de círculos ou desligar efeitos como Neon e Rastro também ajuda.'))

_upd2('zh',
      '圆的数量（1–5000）', '使用的频率分量个数。越少形状越简单、越圆；越多越接近原来的线条。可以用滑块、− / + 按钮或 ↑ ↓ 键调整。',
      '从 1 个圆开始逐渐增加，观察形状如何逐步接近。不仅适用于手绘、图像、文字和示例，也适用于<b>视频和 3D</b>，拉普拉斯画法同样可用。',
      '载入照片或插画后，会自动找出轮廓并变成线条。可以用“傅里叶肖像”试试。修改轮廓灵敏度、线条数量或黑白设置后会<b>立即重新绘制</b>。',
      '修改设置后会立即重新处理同一张图片。把线条数量设为 1，就会把全部连成一笔画。',
      '描出文字和<b>表情符号</b>（😀🐱🌸 等）的轮廓，表情符号还会保留眼睛、嘴巴等内部线条。除了系统字体，还可以选择圆体、手写、像素、毛笔等<b>免费字体（Google Fonts）</b>，也可以载入自己的字体（TTF / OTF / WOFF）。修改文字、字体或大小会立即重新绘制。',
      '<b>拉普拉斯画法也能用于视频。</b>螺旋在后台计算，算好的帧会依次切换。圆组最多可增加到 96 个，较长的轮廓也会被拆分。修改每秒帧数、时长、灵敏度或点数后会自动重新分析。背景默认为“原视频”，并同时播放原声。',
      '“铺满表面的线”会在模型整个表面均匀撒点，再按远近连成一条线，因此能画出表面本身而不只是切片（“切片数量”控制线的密度）。3D 也可以使用拉普拉斯（会伸缩的椭圆）。',
      '保存与分享', '点击顶部的“保存与分享”，可以生成分享链接、图片、动画或作品数据。',
      ['<b>分享链接</b>：图画本身被放进链接里，对方打开时会在自己的屏幕上重新绘制（不会保存到服务器）。可以复制、使用手机的分享菜单，或发布到 X、LINE、Facebook、Bluesky、Reddit 和邮件。',
       '<b>以图片 / GIF 分享</b>：生成图片或 GIF 并直接交给应用（无法直接分享的设备会保存文件）。'],
      '圆的数量就是使用的频率分量个数。圆少时形状又圆又模糊；圆越多，棱角和细节越接近原样。最多可以使用 5000 个。',
      '在“保存与分享”中可以生成分享链接、PNG、透明 PNG、JPEG 图片、WebM 视频、GIF 动画，以及之后可以继续编辑的 JSON 作品数据。',
      ('运行卡顿怎么办？', '当绘制跟不上时，FouriTre 会自动稍微降低绘制分辨率，让动画保持流畅。减少圆组数量或关闭“霓虹”“残影”等效果也会更轻快。'))


def _upd3(code, m3d_bones):
    T[code]['m3d_tips'].append(m3d_bones)


_upd3('ja', '<b>ボーンで動かす</b>：ボーン入りのモデル（PMX・PMD・VRM・glTF・FBX）を読み込むと「動き」が出て、手をふる・歩く・おどるなどを選べます。MMD のモーション（VMD）や、モデルに入っているアニメーションも再生できます。線は体の表面にくっついたまま動くので、動いても形がくずれません。')
_upd3('en', '<b>Move it with bones</b>: load a model with bones (PMX, PMD, VRM, glTF, FBX) and a “Motion” menu appears with wave, walk, dance and more. MMD motions (VMD) and animations stored in the model play too. The lines stay attached to the body surface, so the shape holds together while it moves.')
_upd3('es', '<b>Muévelo con huesos</b>: al cargar un modelo con huesos (PMX, PMD, VRM, glTF, FBX) aparece «Movimiento» con saludar, caminar, bailar y más. También se reproducen movimientos de MMD (VMD) y las animaciones del modelo. Las líneas siguen pegadas a la superficie del cuerpo, así que la forma no se deshace al moverse.')
_upd3('pt', '<b>Mova com ossos</b>: ao carregar um modelo com ossos (PMX, PMD, VRM, glTF, FBX) aparece “Movimento” com acenar, andar, dançar e outros. Movimentos do MMD (VMD) e animações do próprio modelo também tocam. As linhas ficam presas à superfície do corpo, então a forma não se desfaz ao se mover.')
_upd3('zh', '<b>用骨骼让它动起来</b>：载入带骨骼的模型（PMX、PMD、VRM、glTF、FBX）后会出现“动作”，可以选择挥手、走路、跳舞等。也能播放 MMD 动作（VMD）和模型自带的动画。线条始终贴在身体表面，所以动起来形状也不会散。')


def _upd4(code, shown_t, shown_d, m3d_col):
    T[code]['settings'].append((shown_t, shown_d))
    T[code]['m3d_tips'].append(m3d_col)


_upd4('ja', 'はっきり見せる円の数', '大きい円から順に太く描き、残りの小さな円は細い線にまとめて、円がどうつながっているか見やすくします（「くわしく」）。',
      '<b>モデルの色で描く</b>：テクスチャーや材質の色があるモデル（VRM・glTF・MMD など）は、髪・服・肌の色のまま線と円を描きます。ボーン入りのモデルは、読み込むと自然に立つポーズでゆらゆら動き、「動き」から手をふる・おどるなども選べます。')
_upd4('en', 'Circles shown clearly', 'The biggest circles are drawn boldly and the many tiny ones are folded into one thin line, so you can see how the circles connect (Detailed mode).',
      '<b>Drawn in the model’s colours</b>: models with textures or material colours (VRM, glTF, MMD…) are drawn in their own hair, clothes and skin colours, lines and circles alike. A model with bones starts in a relaxed standing pose with a gentle sway; pick wave, dance and more from “Motion”.')
_upd4('es', 'Círculos visibles', 'Los círculos más grandes se dibujan con fuerza y los muy pequeños se pliegan en una línea fina, para ver cómo se encadenan (modo Detallado).',
      '<b>Con los colores del modelo</b>: los modelos con texturas o colores de material (VRM, glTF, MMD…) se dibujan con el color de su pelo, ropa y piel. Un modelo con huesos empieza de pie, relajado y con un suave balanceo; elige saludar, bailar y más en «Movimiento».')
_upd4('pt', 'Círculos visíveis', 'Os maiores círculos são desenhados em destaque e os minúsculos viram uma linha fina, para ver como os círculos se encadeiam (modo Detalhado).',
      '<b>Com as cores do modelo</b>: modelos com texturas ou cores de material (VRM, glTF, MMD…) são desenhados com a cor do cabelo, da roupa e da pele. Um modelo com ossos começa em pé, relaxado e com um balanço suave; escolha acenar, dançar e outros em “Movimento”.')
_upd4('zh', '清晰显示的圆数', '从大到小依次加粗绘制，其余很小的圆合并成一条细线，更容易看清圆是如何连接的（“详细”模式）。',
      '<b>使用模型自身的颜色</b>：带贴图或材质颜色的模型（VRM、glTF、MMD 等）会按头发、衣服和肌肤的颜色绘制线和圆。带骨骼的模型读入后会以放松的站姿轻轻摇摆，还可以在“动作”中选择挥手、跳舞等。')


def _upd5(code, t, d):
    T[code]['settings'].append((t, d))


_upd5('ja', '線と円の色（動画・3D）', '「元の色」はモデルの髪や服、動画の映像の色で描きます。「単色」は選んだ線の色と円の色、「カラフル」は円群ごとに色を変えます。動画・3Dで線や円の色を選ぶと自動で「単色」になります。「円と腕を表示」「動く点を表示」で、円と点をそれぞれ消せます。')
_upd5('en', 'Line & circle colour (video, 3D)', '“Original” uses the colours of the model (hair, clothes) or of the video. “One colour” uses the line and circle colours you pick; “Colourful” gives each circle group its own colour. Picking a line or circle colour in video or 3D switches to “One colour”. “Show circles & arms” and “Show moving dots” hide the circles and the dots separately.')
_upd5('es', 'Color de líneas y círculos (vídeo, 3D)', '«Original» usa los colores del modelo (pelo, ropa) o del vídeo. «Un color» usa los colores de línea y círculo que elijas; «Multicolor» da un color a cada grupo de círculos. Elegir un color en vídeo o 3D cambia a «Un color». «Mostrar círculos y brazos» y «Mostrar puntos móviles» ocultan círculos y puntos por separado.')
_upd5('pt', 'Cor das linhas e círculos (vídeo, 3D)', '“Original” usa as cores do modelo (cabelo, roupa) ou do vídeo. “Uma cor” usa as cores de linha e círculo escolhidas; “Colorido” dá uma cor a cada grupo de círculos. Escolher uma cor em vídeo ou 3D muda para “Uma cor”. “Mostrar círculos e braços” e “Mostrar pontos móveis” escondem círculos e pontos separadamente.')
_upd5('zh', '线和圆的颜色（视频·3D）', '“原色”使用模型（头发、衣服）或视频的颜色；“单色”使用你选的线和圆的颜色；“多彩”让每个圆组颜色不同。在视频或 3D 中选择线或圆的颜色会自动切换为“单色”。“显示圆和连杆”“显示移动的点”可分别隐藏圆和点。')


# ---------- the board, the strip of circles, grabbing and listening
def _upd6(code, toc, play_h, play_intro, play_cards, cap_grab, qs3, qs_note, ui0, modes_intro, examples, n_desc, circles_off, svg, undo_where, keys, labs_intro, mobile, faq_phone, m3d_view):
    t = T[code]
    t['toc'].insert(2, toc)
    t['play_h'], t['play_intro'], t['play_cards'], t['cap_grab'] = play_h, play_intro, play_cards, cap_grab
    t['qs_steps'][2] = qs3
    t['qs_note'] = qs_note
    t['ui'][0] = ui0
    t['modes_intro'] = modes_intro
    t['modes_cards'][3] = (t['modes_cards'][3][0], examples)
    t['settings'][0] = (t['settings'][0][0], n_desc)
    del t['settings'][1]  # "grow from 1" has its own card now
    t['effects'][9] = circles_off
    t['export'].insert(4, svg)
    t['edit'][3] = undo_where
    t['keys'][2:2] = [('<kbd>1</kbd>', keys[0])]
    t['keys'][4:4] = [('<kbd>G</kbd>', keys[1]), ('<kbd>L</kbd>', keys[2])]
    t['labs_intro'] = labs_intro
    t['mobile'] = mobile
    t['faq'][5] = (t['faq'][5][0], faq_phone)
    t['m3d'][1] = m3d_view


_upd6('ja', '円で遊ぶ', '円で遊ぶ',
      '画面の下にある<b>円の帯</b>が、FouriTre のいちばん大事な操作です。いま絵を描いている円が、大きい順に左から並んでいます。',
      [('円の帯', 'つまみを左右に動かすと、使う円の数が変わります。左へ行くほど大まかな形に、右へ行くほど元の線に近づきます。帯の円にマウスを乗せると、その円が絵の中でも太く光り、何番目でどちらに何回まわるかがわかります。'),
       ('1個から増やして見る', '円1個から始めて少しずつ増やし、形ができあがっていく様子を見せます。手描き・画像・文字・お手本・<b>動画・3D</b>のすべてで使えます。'),
       ('円をつかむ', '円の先についた丸い取っ手をつかんで動かすと、その円の大きさと向きが変わり、絵の全体が形を変えます。大きい円ほど変化も大きくなります。元に戻すこともできます。'),
       ('音で聴く', 'いま使っている円をそのまま音にします。円1個は澄んだ音、増やすほど豊かな音色になります。ステレオなので、イヤホンだと横の動きが左、縦の動きが右から聞こえます。')],
      '「円をつかむ」：円の先を動かすと、絵の全体が変わります。',
      ('円の数を変える', '画面の下に並んだ「円の帯」のつまみを左右に動かします。「1個から増やして見る」を押すと、円が増えて形ができあがる様子を見られます。気に入ったら右上の「保存・共有」へ。'),
      'ヒント：描くのが面倒なら「お手本」で花丸やハートを選ぶか、画面下の「おまかせ」を押してみてください。',
      '画面左上で表示を2種類に切り替えられます。<b>かんたん</b>は、よく使う設定だけを表示します。最初はこちらなので、説明を読まなくてもすぐ始められます。設定は「いまのモード・見せ方・エフェクト・色」の4つに分かれていて、上の見出しを押すとそこへ移動します。',
      '画面の左端（スマホは上）に並んだボタンで、エピサイクルにするものを選びます。',
      '花丸・星・ハート・蝶・猫・無限・渦巻・矩形波・π・DNA・フーリエの肖像を、絵を見て選べます。',
      '使う周波数成分の数です。少ないほど丸くシンプルに、多いほど元の線に近づきます。画面下の円の帯、− / + ボタン、↑ ↓ キーで変えられます。',
      ('円と腕・動く点', '回る円と腕、ペン先の光る点を、それぞれ表示・非表示にできます（「見せ方」にあります）。'),
      '<b>ベクター画像（SVG）</b>：描いた線を、拡大してもぼやけない形式で保存します。動画と3Dでも使えます。3Dは線を OBJ でも保存できます。',
      '<b>元に戻す / やり直す</b>：40手前までさかのぼれます。スマホではボードの左上にあります。',
      ['1個から増やして見る', '円をつかむ', '音で聴く'],
      'フラスコの印の<b>ラボ</b>では、「大きい成分だけ残して小さい成分を捨てる」という考え方が、毎日使っている圧縮技術でどう働いているかをさわって確かめられます。すべてブラウザの中で動きます。',
      ['上に並んだボタンで描くものを選ぶと、その設定が下からせり上がります。設定を開いているあいだはボードが縮んで上に収まるので、<b>絵を見ながら</b>色や数を変えられます。ボードに触れるか、同じボタンをもう一度押すと閉じます。',
       '円の帯・再生・1個から・つかむ・聴くは、いつも画面の下にあります。指1本でなぞると線が描けます。細かい線を描くならタブレットとペンがおすすめです。'],
      'はい。ボードに指で描き、上に並んだボタンで描くものを、右上のボタンで設定を選びます。',
      'ドラッグで回転、ホイールやピンチで拡大縮小、ダブルクリックで視点を元に戻せます。「元のモデルを表示」（くわしく）を選ぶと、色とテクスチャーのついたモデルを線の下に重ね、動きも合わせます。サンプルはドーナツ・結び目・花びん・多面体・動く人形です。')
_upd6('en', 'Play with the circles', 'Play with the circles',
      'The <b>strip of circles</b> under the board is the heart of FouriTre. It lines up the circles that are drawing your picture right now, biggest first.',
      [('The strip of circles', 'Slide the handle to change how many circles are used: rough shapes on the left, the original line on the right. Point at a circle in the strip and the same circle lights up in the drawing, with its rank, direction and speed.'),
       ('Grow from 1 circle', 'Starts with a single circle and adds more, so you can watch the shape appear. Works for drawings, images, text, examples, <b>video and 3D</b>.'),
       ('Grab a circle', 'Drag the round handle at the end of a circle’s arm to change its size and angle, and the whole drawing changes shape. The bigger the circle, the bigger the change. You can always undo it.'),
       ('Listen', 'Turns the circles in use into sound: one circle is a pure tone, more circles make it richer. It is in stereo, so with earphones you hear the sideways movement on the left and the up-and-down movement on the right.')],
      'Grab a circle: move one arm and the whole drawing changes.',
      ('Change the number of circles', 'Slide the handle on the strip of circles under the board. “Grow from 1 circle” shows the shape building up. When you like it, press “Save & share” at the top right.'),
      'Tip: don’t want to draw? Pick the flower or the heart in “Examples”, or press “Random” at the bottom of the screen.',
      'There are two views, switched at the top left. <b>Simple</b> shows only the settings you use most. It is the default, so you can start without reading anything. The settings have four parts (the current mode, View, Effects and Colours); press a heading at the top to jump to it.',
      'Choose what to turn into epicycles with the buttons on the left edge (at the top on phones).',
      'Hanamaru (the flower mark Japanese teachers draw on good work), star, heart, butterfly, cat, infinity, spiral, square wave, π, DNA and the Fourier portrait, picked by their pictures.',
      'How many frequency components are used. Fewer gives a simpler, rounder shape; more brings it closer to the original line. Use the strip under the board, the − / + buttons or the ↑ ↓ keys.',
      ('Circles and dots', 'Show or hide the circles with their arms, and the bright moving dots, separately (under “View”).'),
      '<b>Vector image (SVG)</b>: the drawn lines in a format that stays sharp at any size. Works for video and 3D too; 3D lines can also be saved as OBJ.',
      '<b>Undo / Redo</b>: up to 40 steps. On phones the buttons are at the top left of the board.',
      ['Grow from 1 circle', 'Grab a circle', 'Listen'],
      'Press the flask, <b>Labs</b>, to try, hands on, how “keep the big parts, drop the small ones” powers the compression you use every day. Everything runs in your browser.',
      ['Pick what to draw with the buttons at the top and its settings slide up from the bottom. While they are open the board shrinks into the space above, so you can change colors and numbers <b>while watching the drawing</b>. Touch the board, or the same button again, to close them.',
       'The strip of circles, play, From 1, Grab and Listen are always at the bottom of the screen. Swipe with one finger to draw; for fine detail, a tablet and stylus work best.'],
      'Yes. Draw on the board with your finger, choose what to draw with the buttons at the top, and open the settings with the button at the top right.',
      'Drag to rotate, use the wheel or pinch to zoom, and double-click to reset the view. “Show model” (Detailed) puts the model, with its colors and textures, under the lines and moves it along with them. The samples are a donut, a knot, a vase, a polyhedron and a moving doll.')
_upd6('es', 'Juega con los círculos', 'Juega con los círculos',
      'La <b>tira de círculos</b> bajo la pizarra es el corazón de FouriTre. Muestra, de mayor a menor, los círculos que están dibujando ahora mismo.',
      [('La tira de círculos', 'Mueve el control para cambiar cuántos círculos se usan: a la izquierda, formas aproximadas; a la derecha, la línea original. Señala un círculo de la tira y se resaltará también en el dibujo, con su puesto, su sentido y su velocidad.'),
       ('Crecer desde 1 círculo', 'Empieza con un solo círculo y va añadiendo más para que veas cómo aparece la forma. Funciona con dibujos, imágenes, texto, ejemplos, <b>vídeo y 3D</b>.'),
       ('Agarrar un círculo', 'Arrastra el asa redonda de la punta de un círculo para cambiar su tamaño y su ángulo, y todo el dibujo cambiará de forma. Cuanto mayor el círculo, mayor el cambio. Siempre puedes deshacerlo.'),
       ('Escuchar', 'Convierte en sonido los círculos en uso: uno solo es un tono puro y más círculos lo enriquecen. Es estéreo: con auriculares, el movimiento horizontal suena a la izquierda y el vertical a la derecha.')],
      'Agarrar un círculo: mueve un brazo y cambia todo el dibujo.',
      ('Cambia el número de círculos', 'Mueve el control de la tira de círculos bajo la pizarra. «Crecer desde 1 círculo» muestra cómo se forma el dibujo. Cuando te guste, pulsa «Guardar y compartir» arriba a la derecha.'),
      'Consejo: ¿no quieres dibujar? Elige la flor o el corazón en «Ejemplos», o pulsa «Al azar» en la parte inferior.',
      'Hay dos vistas, que se cambian arriba a la izquierda. <b>Sencillo</b> muestra solo los ajustes más usados. Es la predeterminada, así que puedes empezar sin leer nada. Los ajustes tienen cuatro partes (el modo actual, Vista, Efectos y Colores); pulsa un título de arriba para ir a ella.',
      'Elige qué convertir en epiciclos con los botones del borde izquierdo (arriba en el móvil).',
      'Hanamaru (la flor con la que los maestros japoneses premian un buen trabajo), estrella, corazón, mariposa, gato, infinito, espiral, onda cuadrada, π, ADN y el retrato de Fourier, para elegir por su imagen.',
      'Cuántos componentes de frecuencia se usan. Con menos, la forma es más simple y redonda; con más, se acerca a la línea original. Usa la tira bajo la pizarra, los botones − / + o las teclas ↑ ↓.',
      ('Círculos y puntos', 'Muestra u oculta por separado los círculos con sus brazos y los puntos brillantes en movimiento (en «Vista»).'),
      '<b>Imagen vectorial (SVG)</b>: las líneas dibujadas en un formato nítido a cualquier tamaño. También para vídeo y 3D; las líneas 3D se pueden guardar además como OBJ.',
      '<b>Deshacer / Rehacer</b>: hasta 40 pasos. En el móvil, los botones están arriba a la izquierda de la pizarra.',
      ['Crecer desde 1 círculo', 'Agarrar un círculo', 'Escuchar'],
      'Pulsa el matraz, <b>Labs</b>, para probar cómo la idea de «quedarse con lo grande y descartar lo pequeño» hace funcionar la compresión que usas a diario. Todo se ejecuta en tu navegador.',
      ['Elige qué dibujar con los botones de arriba y sus ajustes subirán desde abajo. Mientras están abiertos, la pizarra se encoge en el espacio superior, así que puedes cambiar colores y números <b>mientras ves el dibujo</b>. Toca la pizarra, o el mismo botón otra vez, para cerrarlos.',
       'La tira de círculos, reproducir, Desde 1, Agarrar y Escuchar están siempre en la parte inferior. Desliza un dedo para dibujar; para detalles finos, lo mejor es una tableta con lápiz.'],
      'Sí. Dibuja en la pizarra con el dedo, elige qué dibujar con los botones de arriba y abre los ajustes con el botón de arriba a la derecha.',
      'Arrastra para girar, usa la rueda o pellizca para ampliar y haz doble clic para restablecer la vista. «Mostrar modelo» (Detallado) coloca el modelo, con sus colores y texturas, bajo las líneas y lo mueve con ellas. Los ejemplos son una rosquilla, un nudo, un jarrón, un poliedro y un muñeco que se mueve.')
_upd6('pt', 'Brinque com os círculos', 'Brinque com os círculos',
      'A <b>faixa de círculos</b> abaixo do quadro é o coração do FouriTre. Ela mostra, do maior para o menor, os círculos que estão desenhando agora.',
      [('A faixa de círculos', 'Mova o controle para mudar quantos círculos são usados: à esquerda, formas aproximadas; à direita, a linha original. Aponte para um círculo da faixa e ele também se destaca no desenho, com a posição, o sentido e a velocidade.'),
       ('Crescer a partir de 1 círculo', 'Começa com um único círculo e acrescenta outros, para você ver a forma aparecer. Funciona com desenhos, imagens, texto, exemplos, <b>vídeo e 3D</b>.'),
       ('Pegar um círculo', 'Arraste a alça redonda na ponta de um círculo para mudar o tamanho e o ângulo dele, e o desenho inteiro muda de forma. Quanto maior o círculo, maior a mudança. Sempre dá para desfazer.'),
       ('Ouvir', 'Transforma em som os círculos em uso: um só é um tom puro, e mais círculos o enriquecem. É estéreo: com fones, o movimento horizontal soa à esquerda e o vertical à direita.')],
      'Pegar um círculo: mova um braço e o desenho inteiro muda.',
      ('Mude o número de círculos', 'Mova o controle na faixa de círculos abaixo do quadro. “Crescer a partir de 1 círculo” mostra a forma sendo construída. Quando gostar, toque em “Salvar e compartilhar” no canto superior direito.'),
      'Dica: não quer desenhar? Escolha a flor ou o coração em “Exemplos” ou toque em “Ao acaso” na parte de baixo.',
      'Há duas visualizações, trocadas no canto superior esquerdo. <b>Simples</b> mostra só os ajustes mais usados. É a padrão, então dá para começar sem ler nada. Os ajustes têm quatro partes (o modo atual, Exibição, Efeitos e Cores); toque em um título no topo para ir até ela.',
      'Escolha o que transformar em epiciclos com os botões na borda esquerda (no topo, no celular).',
      'Hanamaru (a flor que professores japoneses desenham em um bom trabalho), estrela, coração, borboleta, gato, infinito, espiral, onda quadrada, π, DNA e o retrato de Fourier, escolhidos pela imagem.',
      'Quantos componentes de frequência são usados. Com menos, a forma é mais simples e redonda; com mais, ela se aproxima da linha original. Use a faixa abaixo do quadro, os botões − / + ou as teclas ↑ ↓.',
      ('Círculos e pontos', 'Mostre ou oculte separadamente os círculos com seus braços e os pontos brilhantes em movimento (em “Exibição”).'),
      '<b>Imagem vetorial (SVG)</b>: as linhas desenhadas em um formato nítido em qualquer tamanho. Também para vídeo e 3D; as linhas 3D também podem ser salvas em OBJ.',
      '<b>Desfazer / Refazer</b>: até 40 passos. No celular, os botões ficam no canto superior esquerdo do quadro.',
      ['Crescer a partir de 1 círculo', 'Pegar um círculo', 'Ouvir'],
      'Toque no frasco, <b>Labs</b>, para experimentar como a ideia de “ficar com o que é grande e descartar o que é pequeno” move a compressão que você usa todo dia. Tudo roda no seu navegador.',
      ['Escolha o que desenhar com os botões no topo e os ajustes sobem de baixo. Enquanto estão abertos, o quadro encolhe no espaço acima, então você muda cores e números <b>vendo o desenho</b>. Toque no quadro, ou no mesmo botão de novo, para fechá-los.',
       'A faixa de círculos, reproduzir, Desde 1, Pegar e Ouvir ficam sempre na parte de baixo da tela. Deslize um dedo para desenhar; para detalhes finos, o melhor é um tablet com caneta.'],
      'Sim. Desenhe no quadro com o dedo, escolha o que desenhar com os botões no topo e abra os ajustes com o botão no canto superior direito.',
      'Arraste para girar, use a roda ou o gesto de pinça para ampliar e clique duas vezes para restaurar a visão. “Mostrar modelo” (Detalhado) coloca o modelo, com cores e texturas, sob as linhas e o move junto com elas. Os exemplos são uma rosquinha, um nó, um vaso, um poliedro e um boneco que se mexe.')
_upd6('zh', '玩转圆', '玩转圆',
      '画板下方的<b>圆之带</b>是 FouriTre 的核心。正在绘制图画的圆，从大到小依次排列在这里。',
      [('圆之带', '左右拖动把手即可改变所用圆的数量：越靠左形状越粗略，越靠右越接近原来的线条。把鼠标移到带中的某个圆上，画中的同一个圆会高亮，并显示它的排名、方向和转速。'),
       ('从 1 个开始增加', '从一个圆开始逐渐增加，观看形状一步步成形。手绘、图片、文字、示例、<b>视频和 3D</b> 都可以使用。'),
       ('抓住圆', '拖动圆末端的圆形把手，就能改变这个圆的大小和角度，整幅画也随之变形。圆越大，变化越大。随时可以撤销。'),
       ('听声音', '把正在使用的圆变成声音：一个圆是纯音，圆越多音色越丰富。声音是立体声，戴上耳机可以听到左右方向的运动在左耳，上下方向的运动在右耳。')],
      '抓住圆：移动一条臂，整幅画都会改变。',
      ('改变圆的数量', '左右拖动画板下方“圆之带”的把手。按“从 1 个开始增加”可以观看形状逐渐成形。满意后，点击右上角的“保存与分享”。'),
      '提示：不想自己画？在“示例”中选择花丸或爱心，或点击屏幕下方的“随机”。',
      '左上角可切换两种界面。<b>简单</b>只显示最常用的设置，默认就是它，不看说明也能马上开始。设置分为四部分（当前模式、显示、效果、颜色），点击上方的标题即可跳转。',
      '用左侧边缘（手机在上方）的按钮选择要变成本轮的内容。',
      '花丸（日本老师在优秀作业上画的花形标记）、星形、爱心、蝴蝶、猫、无限、螺旋、方波、π、DNA 和傅里叶肖像，看图选择。',
      '使用的频率分量数量。越少形状越简单圆润，越多越接近原来的线条。可用画板下方的圆之带、− / + 按钮或 ↑ ↓ 键调节。',
      ('圆与点', '可分别显示或隐藏圆和臂，以及移动的亮点（在“显示”中）。'),
      '<b>矢量图（SVG）</b>：以放大也不模糊的格式保存线条。视频和 3D 也可使用；3D 线条还能保存为 OBJ。',
      '<b>撤销 / 重做</b>：最多 40 步。手机上按钮位于画板左上角。',
      ['从 1 个开始增加', '抓住圆', '听声音'],
      '点击烧瓶图标的<b>实验室</b>，亲手体验“保留大的成分，舍弃小的成分”这一思路如何用在日常的压缩技术中。一切都在浏览器中运行。',
      ['用上方的按钮选择要画的内容，对应的设置会从下方升起。设置打开时，画板会缩小到上方的空间里，因此可以<b>一边看画</b>一边调整颜色和数量。触碰画板或再次点击同一按钮即可关闭。',
       '圆之带、播放、从1个、抓住、听始终位于屏幕下方。用一根手指滑动即可画线；要画精细的线条，推荐使用平板和触控笔。'],
      '可以。用手指在画板上绘画，用上方的按钮选择内容，用右上角的按钮打开设置。',
      '拖动旋转，用滚轮或双指缩放，双击恢复视角。选择“显示原模型”（详细）后，带颜色和贴图的模型会叠在线条下方，并随动作一起运动。示例有甜甜圈、绳结、花瓶、多面体和会动的人偶。')

# names of effects and themes exactly as the app shows them; the whole screen takes the colours of the board
for _c, _fx, _th in [
    ('ja', ('ネオン', '星空', '筆づかい'), ('（夜・黒板・紙・ネオン・海・夕焼け）でまとめて変えることもできます。', '（黒板・紙・夜空・深海・夕焼け・ネオン）でまとめて変えることもできます。ボタンやパネルの色も、選んだ色に合わせて変わります。')),
    ('en', ('Neon', 'Starfield', 'Brush'), ('(Night, Chalkboard, Paper, Neon, Ocean, Sunset).', '(Chalkboard, Paper, Night, Ocean, Sunset, Neon). Buttons and panels take on the colors you pick.')),
    ('es', ('Neón', 'Estrellas', 'Pincel'), ('(Noche, Pizarra, Papel, Neón, Océano, Atardecer).', '(Pizarra, Papel, Noche, Océano, Atardecer, Neón). Los botones y paneles adoptan los colores que elijas.')),
    ('pt', ('Neon', 'Estrelas', 'Pincel'), ('(Noite, Lousa, Papel, Neon, Oceano, Pôr do sol).', '(Lousa, Papel, Noite, Oceano, Pôr do sol, Neon). Botões e painéis assumem as cores que você escolher.')),
    ('zh', ('霓虹', '星空', '笔触'), ('（夜晚、黑板、纸张、霓虹、海洋、晚霞）一次性切换。', '（黑板、纸、夜空、深海、晚霞、霓虹）一次性切换。按钮和面板的颜色也会随之改变。')),
]:
    _t = T[_c]
    for _i, _n in zip((3, 7, 8), _fx):
        _t['effects'][_i] = (_n, _t['effects'][_i][1])
    _k = next(i for i, (a, d) in enumerate(_t['settings']) if _th[0] in d)
    _t['settings'][_k] = (_t['settings'][_k][0], _t['settings'][_k][1].replace(*_th))
