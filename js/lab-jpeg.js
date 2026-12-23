// Image lab: JPEG-style 8x8 DCT compression and whole-image 2D FFT filtering.
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons, stepBar, bindSteps, glossary, tryBox } from './lab.js';

const QL = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99].concat(new Array(32).fill(99));
const ZZ = (() => { const o = []; for (let s = 0; s < 15; s++) { const d = []; for (let y = 0; y < 8; y++) { const x = s - y; if (x >= 0 && x < 8) d.push(y * 8 + x); } o.push(...(s % 2 ? d : d.reverse())); } return o; })();
const C8 = (() => { const c = new Float64Array(64); for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) c[u * 8 + x] = (u ? Math.sqrt(.25) : Math.sqrt(.125)) * Math.cos((2 * x + 1) * u * Math.PI / 16); return c; })();

const L5 = (ja, en, es, pt, zh) => [ja, en, es, pt, zh];
const STR = {
  ljExpl: ['写真を8×8のマス目に分けて、マスごとに「模様の成分」（DCT・フーリエ変換の仲間）に分解します。人の目に目立たない細かい模様の成分を粗く丸めて捨てるのがJPEG圧縮です。', 'JPEG splits a photo into 8×8 tiles and turns each tile into "pattern ingredients" (the DCT, a cousin of the Fourier transform). Fine patterns the eye barely notices are rounded off and thrown away.', 'JPEG divide la foto en bloques de 8×8 y convierte cada uno en «ingredientes de patrón» (la DCT, prima de la transformada de Fourier). Los patrones finos que apenas se notan se redondean y se descartan.', 'O JPEG divide a foto em blocos 8×8 e transforma cada um em "ingredientes de padrão" (a DCT, prima da transformada de Fourier). Padrões finos que o olho mal nota são arredondados e descartados.', 'JPEG 把照片分成 8×8 的小块，再把每块分解成"花纹成分"（DCT，傅里叶变换的近亲）。人眼不易察觉的细小花纹会被粗略取整并丢弃。'],
  ljExplF: ['画像全体をフーリエ変換すると、中心ほどゆるやかな変化（低い周波数）、外側ほど細かい模様（高い周波数）になります。強い成分だけ残しても、意外と元の画像がわかります。', 'Fourier-transform the whole picture: the centre holds slow changes (low frequencies), the edges fine detail (high frequencies). Keep only the strongest parts and the picture is still surprisingly recognisable.', 'Al transformar toda la imagen, el centro guarda los cambios suaves (frecuencias bajas) y los bordes el detalle fino (altas). Aun conservando solo lo más fuerte, la imagen se reconoce sorprendentemente bien.', 'Transformando a imagem inteira, o centro guarda as mudanças suaves (frequências baixas) e as bordas o detalhe fino (altas). Mantendo só o mais forte, a imagem ainda é surpreendentemente reconhecível.', '对整张图做傅里叶变换：中心是缓慢的变化（低频），外侧是细小的花纹（高频）。只保留最强的成分，原图依然出奇地清晰可辨。'],
  ljPick: ['画像を選ぶ', 'Choose image', 'Elegir imagen', 'Escolher imagem', '选择图片'],
  ljFourier: ['フーリエの肖像', 'Fourier portrait', 'Retrato de Fourier', 'Retrato de Fourier', '傅里叶肖像'],
  ljPattern: ['しま模様', 'Test pattern', 'Patrón de prueba', 'Padrão de teste', '条纹测试图'],
  ljMode: ['方式', 'Method', 'Método', 'Método', '方式'],
  ljJpeg: ['JPEG', 'JPEG', 'JPEG', 'JPEG', 'JPEG'],
  ljKeep: ['8×8で係数を残す', 'Keep 8×8 terms', 'Mantener términos 8×8', 'Manter termos 8×8', '保留 8×8 系数'],
  ljFft: ['画像全体のフーリエ', 'Whole-image Fourier', 'Fourier de toda la imagen', 'Fourier da imagem inteira', '整图傅里叶'],
  ljQ: ['画質（大きいほどきれい）', 'Quality (higher = cleaner)', 'Calidad (más = más limpio)', 'Qualidade (maior = mais limpo)', '画质（越大越清晰）'],
  ljK: ['1マスに残す係数（64個中）', 'Terms kept per tile (of 64)', 'Términos por bloque (de 64)', 'Termos por bloco (de 64)', '每块保留的系数（共 64 个）'],
  ljSub: ['色を間引く（4:2:0）', 'Colour subsampling (4:2:0)', 'Submuestreo de color (4:2:0)', 'Subamostragem de cor (4:2:0)', '色度抽样（4:2:0）'],
  ljSubH: ['人の目は明るさより色の細かさに鈍いので、色の情報を半分の解像度にします', 'Eyes are less sharp for colour than brightness, so colour is stored at half resolution', 'El ojo distingue peor el color que el brillo, así que el color se guarda a media resolución', 'O olho distingue menos a cor que o brilho, então a cor é guardada em meia resolução', '人眼对颜色细节不如亮度敏感，所以颜色信息只保留一半分辨率'],
  ljTop: ['強い成分だけ残す', 'Strongest only', 'Solo lo más fuerte', 'Só o mais forte', '只留最强成分'],
  ljLow: ['ローパス（ぼかし）', 'Low-pass (blur)', 'Paso bajo (desenfoque)', 'Passa-baixa (desfoque)', '低通（模糊）'],
  ljHigh: ['ハイパス（輪郭）', 'High-pass (edges)', 'Paso alto (bordes)', 'Passa-alta (bordas)', '高通（轮廓）'],
  ljPct: ['残す成分の割合', 'Share of components kept', 'Proporción conservada', 'Proporção mantida', '保留成分的比例'],
  ljRad: ['カットオフ周波数（通す・消すの境目）', 'Cut-off frequency', 'Frecuencia de corte', 'Frequência de corte', '截止频率'],
  ljOrig: ['元の画像', 'Original', 'Original', 'Original', '原图'],
  ljRes: ['圧縮後', 'Compressed', 'Comprimida', 'Comprimida', '压缩后'],
  ljResF: ['戻した画像', 'Rebuilt', 'Reconstruida', 'Reconstruída', '还原后的图'],
  ljSpec: ['スペクトル（中心が低い周波数）', 'Spectrum (centre = low frequency)', 'Espectro (centro = baja frecuencia)', 'Espectro (centro = baixa frequência)', '频谱（中心为低频）'],
  ljDiff: ['差（4倍に強調）', 'Difference (×4)', 'Diferencia (×4)', 'Diferença (×4)', '差异（放大 4 倍）'],
  ljSize: ['推定サイズ', 'Estimated size', 'Tamaño estimado', 'Tamanho estimado', '估计大小'],
  ljRatio: ['元のデータに対して', 'Of the raw data', 'Del dato original', 'Dos dados brutos', '相对于原始数据'],
  ljKept: ['残った係数', 'Terms kept', 'Términos conservados', 'Termos mantidos', '保留的系数'],
  ljPsnr: ['画質の数値（PSNR）', 'Quality score (PSNR)', 'Calidad (PSNR)', 'Qualidade (PSNR)', '画质数值（PSNR）'],
  ljNote: ['サイズは JPEG の仕組みから計算した目安です。', 'Sizes are estimates based on how JPEG encodes data.', 'Los tamaños son estimaciones según cómo codifica JPEG.', 'Os tamanhos são estimativas baseadas em como o JPEG codifica.', '大小是根据 JPEG 编码方式估算的参考值。'],
  ljBlock: ['8×8 のマスをのぞく（画像をタップ）', 'Inside one 8×8 tile (tap the image)', 'Dentro de un bloque 8×8 (toca la imagen)', 'Dentro de um bloco 8×8 (toque na imagem)', '查看一个 8×8 小块（点击图片）'],
  ljBOrig: ['元のマス', 'Tile', 'Bloque', 'Bloco', '原块'],
  ljBCoef: ['係数（左上ほど粗い模様）', 'Terms (top-left = coarse)', 'Términos (arriba izq. = grueso)', 'Termos (sup. esq. = grosso)', '系数（左上为粗花纹）'],
  ljBRes: ['戻したマス', 'Rebuilt tile', 'Bloque reconstruido', 'Bloco reconstruído', '还原块'],
  ljBasis: ['64種類の模様（明るい枠＝残った成分）', 'The 64 patterns (lit = kept)', 'Los 64 patrones (iluminado = conservado)', 'Os 64 padrões (aceso = mantido)', '64 种花纹（亮框＝保留）'],
  lj1: L5('色の変換', 'Colour', 'Color', 'Cor', '颜色转换'),
  lj2: L5('DCT（模様に分解）', 'DCT (patterns)', 'DCT (patrones)', 'DCT (padrões)', 'DCT（分解成花纹）'),
  lj3: L5('量子化', 'Quantisation', 'Cuantización', 'Quantização', '量化'),
  lj4: L5('符号化', 'Encoding', 'Codificación', 'Codificação', '编码'),
  lj5: L5('2Dフーリエ', '2D Fourier', 'Fourier 2D', 'Fourier 2D', '二维傅里叶'),
  jx1: L5('JPEGはまず色を <b class="tm">RGB</b> から、明るさ <b class="tm">Y</b> と2つの色差 <b class="tm">Cb・Cr</b> に変換します（<b class="tm">YCbCr</b>）。人の目は明るさの細かさには敏感でも、色の細かさには鈍いので、色差だけ解像度を落とします（<b class="tm">クロマサブサンプリング</b>）。4:2:0 なら色のデータは4分の1です。',
    'JPEG first converts <b class="tm">RGB</b> into brightness <b class="tm">Y</b> and two colour differences <b class="tm">Cb, Cr</b> (<b class="tm">YCbCr</b>). Our eyes see fine detail in brightness but not in colour, so the colour channels are stored at lower resolution (<b class="tm">chroma subsampling</b>). 4:2:0 keeps a quarter of the colour data.',
    'JPEG convierte <b class="tm">RGB</b> en brillo <b class="tm">Y</b> y dos diferencias de color <b class="tm">Cb, Cr</b> (<b class="tm">YCbCr</b>). El ojo ve detalle en el brillo pero no en el color, así que el color se guarda con menos resolución (<b class="tm">submuestreo de croma</b>). 4:2:0 guarda un cuarto del color.',
    'O JPEG converte <b class="tm">RGB</b> em brilho <b class="tm">Y</b> e duas diferenças de cor <b class="tm">Cb, Cr</b> (<b class="tm">YCbCr</b>). O olho vê detalhes no brilho, mas não na cor, então a cor é guardada com menos resolução (<b class="tm">subamostragem de croma</b>). 4:2:0 guarda um quarto da cor.',
    'JPEG 先把 <b class="tm">RGB</b> 转换成亮度 <b class="tm">Y</b> 和两个色差 <b class="tm">Cb、Cr</b>（<b class="tm">YCbCr</b>）。人眼对亮度细节敏感、对颜色细节迟钝，所以只降低色差的分辨率（<b class="tm">色度抽样</b>）。4:2:0 时颜色数据只剩四分之一。'),
  jx2: L5('画像を 8×8 のマス（<b class="tm">ブロック</b>）に分け、マスごとに <b class="tm">DCT（離散コサイン変換）</b>で「64種類のしま模様（<b class="tm">基底関数</b>）がどれだけ混ざっているか」に分解します。左上の <b class="tm">DC成分</b> はマスの平均の明るさ、右下ほど細かい模様（高い周波数）です。ふつうの写真では左上に大きな値が集まります（<b class="tm">エネルギーの集中</b>）。下の数で、ジグザグ順の先頭から何個残すかを変えてみましょう。',
    'The image is cut into 8×8 <b class="tm">blocks</b>, and each block is split by the <b class="tm">DCT (discrete cosine transform)</b> into how much of each of 64 stripe patterns (<b class="tm">basis functions</b>) it contains. Top-left is the <b class="tm">DC term</b> (average brightness); further right/down are finer patterns (higher frequencies). In photos the big values gather at the top-left (<b class="tm">energy compaction</b>). Change how many terms are kept in zigzag order.',
    'La imagen se corta en <b class="tm">bloques</b> 8×8 y cada uno se descompone con la <b class="tm">DCT (transformada de coseno discreta)</b> en cuánto contiene de 64 patrones de franjas (<b class="tm">funciones base</b>). Arriba a la izquierda está el <b class="tm">término DC</b> (brillo medio); hacia abajo a la derecha, patrones más finos. En fotos los valores grandes se juntan arriba a la izquierda (<b class="tm">compactación de energía</b>).',
    'A imagem é cortada em <b class="tm">blocos</b> 8×8 e cada um é decomposto pela <b class="tm">DCT (transformada de cosseno discreta)</b> em quanto contém de 64 padrões de listras (<b class="tm">funções de base</b>). No canto superior esquerdo fica o <b class="tm">termo DC</b> (brilho médio); para baixo e à direita, padrões mais finos. Em fotos os valores grandes se concentram no canto (<b class="tm">compactação de energia</b>).',
    '把图像切成 8×8 的<b class="tm">块</b>，每块用 <b class="tm">DCT（离散余弦变换）</b>分解成"64 种条纹花纹（<b class="tm">基函数</b>）各混合了多少"。左上角的 <b class="tm">DC 分量</b>是块的平均亮度，越往右下越是细的花纹（高频）。普通照片的大数值集中在左上（<b class="tm">能量集中</b>）。'),
  jx3: L5('DCTの係数を、<b class="tm">量子化テーブル</b>の数で割って整数に丸めます（<b class="tm">量子化</b>）。テーブルは右下（細かい模様）ほど大きな数なので、細かい模様ほど粗く丸められて <b class="tm">0</b> になりやすい。<b class="tm">画質（Quality）</b>はこのテーブル全体を何倍にするかを決めます。JPEGで情報が失われる（<b class="tm">非可逆</b>）のはこの手順だけ。下げすぎると <b class="tm">ブロックノイズ</b> や輪郭まわりの <b class="tm">モスキートノイズ</b> が出ます。',
    'Each DCT term is divided by a number from the <b class="tm">quantisation table</b> and rounded (<b class="tm">quantisation</b>). The table grows towards the bottom-right, so fine patterns are rounded harder and often become <b class="tm">0</b>. <b class="tm">Quality</b> scales the whole table. This is the only step where JPEG loses information (<b class="tm">lossy</b>); too low gives <b class="tm">blocking</b> and <b class="tm">mosquito noise</b> around edges.',
    'Cada término DCT se divide por un número de la <b class="tm">tabla de cuantización</b> y se redondea (<b class="tm">cuantización</b>). La tabla crece hacia abajo a la derecha, así que los patrones finos se redondean más y suelen quedar en <b class="tm">0</b>. La <b class="tm">calidad</b> escala toda la tabla. Es el único paso con pérdida; demasiado bajo produce <b class="tm">bloques</b> y <b class="tm">ruido mosquito</b>.',
    'Cada termo DCT é dividido por um número da <b class="tm">tabela de quantização</b> e arredondado (<b class="tm">quantização</b>). A tabela cresce para baixo e à direita, então padrões finos viram <b class="tm">0</b> com mais facilidade. A <b class="tm">qualidade</b> escala a tabela inteira. É o único passo com perda; baixo demais gera <b class="tm">blocos</b> e <b class="tm">ruído mosquito</b>.',
    '把 DCT 系数除以<b class="tm">量化表</b>中的数并取整（<b class="tm">量化</b>）。表中越往右下数越大，所以细花纹被舍入得更粗，容易变成 <b class="tm">0</b>。<b class="tm">画质（Quality）</b>决定整张表放大多少倍。JPEG 只有这一步会丢失信息（<b class="tm">有损</b>）；太低会出现<b class="tm">块效应</b>和边缘的<b class="tm">蚊式噪声</b>。'),
  jx4: L5('量子化した64個の数を、左上から <b class="tm">ジグザグ</b> の順に並べます。後ろの方は 0 ばかりになるので「0が何個続いて次に何が来るか」で書く <b class="tm">ランレングス符号化</b> が効き、最後は <b class="tm">EOB</b>（ここから先は全部0）の1語で終わります。よく出る組み合わせほど短いビット列で表す <b class="tm">ハフマン符号化</b> で、さらに小さくなります。ここまでは情報を失いません（<b class="tm">可逆</b>）。',
    'The 64 quantised numbers are read in <b class="tm">zigzag</b> order from the top-left. The tail is mostly zeros, so <b class="tm">run-length coding</b> writes "how many zeros, then which value", ending with a single <b class="tm">EOB</b> (end of block). <b class="tm">Huffman coding</b> then gives frequent pairs shorter bit codes. These steps lose nothing (<b class="tm">lossless</b>).',
    'Los 64 números cuantizados se leen en <b class="tm">zigzag</b> desde arriba a la izquierda. El final son casi todo ceros, así que la <b class="tm">codificación por longitud de serie</b> escribe «cuántos ceros y luego qué valor», y termina con un <b class="tm">EOB</b>. La <b class="tm">codificación Huffman</b> da códigos más cortos a lo frecuente. Sin pérdida.',
    'Os 64 números quantizados são lidos em <b class="tm">zigue-zague</b> a partir do canto superior esquerdo. O final é quase só zeros, então a <b class="tm">codificação por comprimento de série</b> escreve "quantos zeros e depois qual valor", terminando com um <b class="tm">EOB</b>. A <b class="tm">codificação de Huffman</b> dá códigos menores ao que é frequente. Sem perda.',
    '把量化后的 64 个数从左上按<b class="tm">之字形</b>顺序排列。后面几乎都是 0，所以用"连续几个 0、接着是什么值"来写的<b class="tm">游程编码</b>很有效，最后以一个 <b class="tm">EOB</b>（之后全是 0）结束。<b class="tm">霍夫曼编码</b>再给常见的组合分配更短的比特串。这些步骤不丢信息（<b class="tm">无损</b>）。'),
  jSub: L5('クロマサブサンプリング', 'Chroma subsampling', 'Submuestreo de croma', 'Subamostragem de croma', '色度抽样'),
  jChan: L5('Y（明るさ）・Cb（青み）・Cr（赤み）', 'Y (brightness) · Cb (blue diff.) · Cr (red diff.)', 'Y (brillo) · Cb (azul) · Cr (rojo)', 'Y (brilho) · Cb (azul) · Cr (vermelho)', 'Y（亮度）· Cb（蓝色差）· Cr（红色差）'),
  jQt: L5('量子化テーブル（明るさ用、今の画質）', 'Quantisation table (brightness, current quality)', 'Tabla de cuantización (brillo, calidad actual)', 'Tabela de quantização (brilho, qualidade atual)', '量化表（亮度用，当前画质）'),
  jQc: L5('量子化後の係数（選んだマス）', 'Quantised terms (selected tile)', 'Términos cuantizados (bloque elegido)', 'Termos quantizados (bloco escolhido)', '量化后的系数（所选块）'),
  jZz: L5('ジグザグ順に並べた数と（0の数, 値）の組', 'Zigzag order and (zero run, value) pairs', 'Orden zigzag y pares (ceros, valor)', 'Ordem zigue-zague e pares (zeros, valor)', '之字形顺序与（0 的个数, 值）对'),
  jBits: L5('このマスのビット数（推定）', 'Bits for this tile (est.)', 'Bits de este bloque (est.)', 'Bits deste bloco (est.)', '此块的比特数（估计）'),
  jBpp: L5('1画素あたりのビット（bpp）', 'Bits per pixel (bpp)', 'Bits por píxel (bpp)', 'Bits por pixel (bpp)', '每像素比特（bpp）'),
  jZero: L5('0になった係数', 'Terms rounded to 0', 'Términos a 0', 'Termos zerados', '变为 0 的系数'),
  jTap: L5('結果の画像をタップすると、そのマスの中身を表示します', 'Tap the result to inspect that tile', 'Toca el resultado para ver ese bloque', 'Toque no resultado para ver esse bloco', '点击结果图片即可查看该块'),
  jHover: L5('係数にマウスを乗せると、その模様が見えます', 'Hover a term to see its pattern', 'Pasa el ratón por un término para ver su patrón', 'Passe o mouse em um termo para ver o padrão', '把鼠标移到系数上即可看到对应花纹'),
  jtA: L5('色を1/4にしても（4:2:0）見た目はほぼ同じ', 'Colour at 1/4 (4:2:0) looks almost the same', 'Color a 1/4 (4:2:0) casi igual', 'Cor a 1/4 (4:2:0) quase igual', '颜色只留 1/4（4:2:0）看起来几乎一样'),
  jtB: L5('しま模様で色の間引きの限界を見る（文字の赤い縁）', 'See the limits on the test pattern (red text edges)', 'Ver los límites con el patrón (bordes rojos)', 'Ver os limites no padrão (bordas vermelhas)', '用条纹图看抽样的极限（文字的红边）'),
  jtC: L5('係数を1個だけ（DCのみ）→ モザイクになる', 'Keep 1 term (DC only) → a mosaic', 'Solo 1 término (DC) → mosaico', 'Só 1 termo (DC) → mosaico', '只留 1 个系数（仅 DC）→ 变成马赛克'),
  jtD: L5('6個だけでもかなりわかる', 'Only 6 terms is already recognisable', 'Con 6 términos ya se reconoce', 'Com 6 termos já dá para reconhecer', '只留 6 个就能看出大概'),
  jtE: L5('画質 5：ブロックノイズ', 'Quality 5: blocking', 'Calidad 5: bloques', 'Qualidade 5: blocos', '画质 5：块效应'),
  jtF: L5('しま模様＋画質 20：輪郭のモスキートノイズ', 'Test pattern + quality 20: mosquito noise', 'Patrón + calidad 20: ruido mosquito', 'Padrão + qualidade 20: ruído mosquito', '条纹图 + 画质 20：蚊式噪声'),
  jtG: L5('画質 90 と 30 で 0 の数とビット数を比べる', 'Compare zeros and bits at quality 90 vs 30', 'Compara ceros y bits con calidad 90 y 30', 'Compare zeros e bits com qualidade 90 e 30', '比较画质 90 和 30 时 0 的个数与比特数'),
  jtH: L5('ローパス：画像全体の高い周波数を消すとぼける', 'Low-pass: removing high frequencies blurs', 'Paso bajo: quitar altas frecuencias desenfoca', 'Passa-baixa: tirar altas frequências desfoca', '低通：去掉高频会变模糊'),
  jtI: L5('ハイパス：低い周波数を消すと輪郭だけ残る', 'High-pass: removing low frequencies leaves edges', 'Paso alto: quitar bajas frecuencias deja bordes', 'Passa-alta: tirar baixas frequências deixa bordas', '高通：去掉低频只剩轮廓'),
  gj1: L5('YCbCr', 'YCbCr', 'YCbCr', 'YCbCr', 'YCbCr'),
  gj1d: L5('明るさ（Y）と、青み・赤みの差（Cb・Cr）で色を表す方法。テレビ放送から来た考え方', 'Colour as brightness (Y) plus blue and red differences (Cb, Cr); it comes from television', 'Color como brillo (Y) más diferencias de azul y rojo (Cb, Cr); viene de la televisión', 'Cor como brilho (Y) mais diferenças de azul e vermelho (Cb, Cr); vem da televisão', '用亮度（Y）与蓝、红色差（Cb、Cr）表示颜色，源自电视广播'),
  gj2: L5('クロマサブサンプリング（4:4:4 / 4:2:2 / 4:2:0）', 'Chroma subsampling (4:4:4 / 4:2:2 / 4:2:0)', 'Submuestreo de croma (4:4:4 / 4:2:2 / 4:2:0)', 'Subamostragem de croma (4:4:4 / 4:2:2 / 4:2:0)', '色度抽样（4:4:4 / 4:2:2 / 4:2:0）'),
  gj2d: L5('4:4:4は間引きなし、4:2:2は横半分、4:2:0は縦横とも半分の色情報', '4:4:4 keeps all colour, 4:2:2 halves it across, 4:2:0 halves it across and down', '4:4:4 todo el color, 4:2:2 mitad horizontal, 4:2:0 mitad en ambos', '4:4:4 toda a cor, 4:2:2 metade na horizontal, 4:2:0 metade nas duas', '4:4:4 不抽样，4:2:2 横向减半，4:2:0 横纵都减半'),
  gj3: L5('DCT（離散コサイン変換）', 'DCT (discrete cosine transform)', 'DCT (transformada de coseno discreta)', 'DCT (transformada de cosseno discreta)', 'DCT（离散余弦变换）'),
  gj3d: L5('フーリエ変換の仲間で、コサイン波だけで表す変換。端の処理がなめらかで、エネルギーが少数の係数に集まりやすい', 'A cousin of the Fourier transform using only cosines; it handles block edges smoothly and packs energy into few terms', 'Pariente de Fourier que solo usa cosenos; trata bien los bordes y concentra la energía en pocos términos', 'Parente de Fourier que usa só cossenos; trata bem as bordas e concentra a energia em poucos termos', '傅里叶变换的近亲，只用余弦波表示；边界处理平滑，能量容易集中在少数系数'),
  gj4: L5('DC成分・AC成分', 'DC and AC terms', 'Términos DC y AC', 'Termos DC e AC', 'DC 分量与 AC 分量'),
  gj4d: L5('DCは0番目（平均の明るさ）、ACは残り63個の模様の成分', 'DC is term 0 (average brightness); AC are the other 63 pattern terms', 'DC es el término 0 (brillo medio); AC son los otros 63', 'DC é o termo 0 (brilho médio); AC são os outros 63', 'DC 是第 0 个（平均亮度），AC 是其余 63 个花纹成分'),
  gj5: L5('量子化テーブル・画質', 'Quantisation table & quality', 'Tabla de cuantización y calidad', 'Tabela de quantização e qualidade', '量化表与画质'),
  gj5d: L5('係数ごとの「丸める細かさ」。画質50で標準、画質を上げると数が小さく（細かく）なる', 'How coarsely each term is rounded. Quality 50 is the standard table; higher quality makes the numbers smaller (finer)', 'Lo grueso del redondeo por término. Calidad 50 es la tabla estándar; más calidad, números menores', 'Quão grosso é o arredondamento por termo. Qualidade 50 é a tabela padrão; mais qualidade, números menores', '每个系数"舍入的粗细"。画质 50 为标准表，画质越高数越小（越细）'),
  gj6: L5('ブロックノイズ・モスキートノイズ', 'Blocking & mosquito noise', 'Bloques y ruido mosquito', 'Blocos e ruído mosquito', '块效应与蚊式噪声'),
  gj6d: L5('マスの境目が見える乱れと、くっきりした輪郭のまわりに出るもやもや', 'Visible tile borders, and the shimmer that appears around sharp edges', 'Bordes de bloque visibles y el parpadeo alrededor de bordes nítidos', 'Bordas de bloco visíveis e a névoa em volta de contornos nítidos', '块边界可见的失真，以及清晰轮廓周围的模糊杂点'),
  gj7: L5('ジグザグスキャン・ランレングス・EOB', 'Zigzag scan, run-length, EOB', 'Zigzag, longitud de serie, EOB', 'Zigue-zague, comprimento de série, EOB', '之字形扫描、游程、EOB'),
  gj7d: L5('低い周波数から順に並べ、0の連続を数で書き、残りが全部0なら EOB で打ち切る', 'Order from low to high frequency, write runs of zeros as counts, stop with EOB when the rest are zero', 'Ordenar de baja a alta frecuencia, escribir series de ceros como cuentas y terminar con EOB', 'Ordenar de baixa a alta frequência, escrever séries de zeros como contagens e terminar com EOB', '按低频到高频排列，用数字记录连续的 0，剩下全为 0 时用 EOB 结束'),
  gj8: L5('ハフマン符号化', 'Huffman coding', 'Codificación Huffman', 'Codificação de Huffman', '霍夫曼编码'),
  gj8d: L5('よく出る記号ほど短いビット列を割り当てる可逆圧縮。ZIPやPNGでも使われる', 'Lossless coding that gives frequent symbols shorter codes; also used in ZIP and PNG', 'Codificación sin pérdida que da códigos cortos a lo frecuente; también en ZIP y PNG', 'Codificação sem perda que dá códigos curtos ao frequente; também em ZIP e PNG', '给常见符号分配更短比特串的无损压缩，ZIP 和 PNG 也在用'),
  gj9: L5('PSNR・bpp', 'PSNR & bpp', 'PSNR y bpp', 'PSNR e bpp', 'PSNR 与 bpp'),
  gj9d: L5('PSNRは元画像との差を表す数値（dB、大きいほど近い。30〜40dBが目安）。bppは1画素あたりのビット数（無圧縮は24）', 'PSNR measures closeness to the original (dB, higher is closer; 30–40 dB is typical). bpp is bits per pixel (24 when uncompressed)', 'PSNR mide la cercanía al original (dB; 30–40 dB es típico). bpp son bits por píxel (24 sin comprimir)', 'PSNR mede a proximidade do original (dB; 30–40 dB é típico). bpp são bits por pixel (24 sem compressão)', 'PSNR 表示与原图的差距（dB，越大越接近，30–40dB 为常见）。bpp 是每像素比特数（未压缩为 24）'),
  gj10: L5('空間周波数', 'Spatial frequency', 'Frecuencia espacial', 'Frequência espacial', '空间频率'),
  gj10d: L5('画像の中で明るさがどれだけ細かく変わるか。しま模様の細かさ（1画素あたりの周期数）', 'How quickly brightness changes across the picture: how fine the stripes are (cycles per pixel)', 'Qué tan rápido cambia el brillo en la imagen: lo finas que son las franjas', 'Quão rápido o brilho muda na imagem: quão finas são as listras', '图像中亮度变化的快慢，即条纹的细密程度'),
  gj11: L5('ローパス・ハイパス・カットオフ', 'Low-pass, high-pass, cut-off', 'Paso bajo, paso alto, corte', 'Passa-baixa, passa-alta, corte', '低通、高通、截止'),
  gj11d: L5('ローパスは境目（カットオフ）より低い周波数だけ通す＝ぼかし、ハイパスは高い周波数だけ通す＝輪郭抽出', 'Low-pass keeps only frequencies below the cut-off (blur); high-pass keeps only those above it (edge detection)', 'Paso bajo deja solo frecuencias bajo el corte (desenfoque); paso alto solo las de arriba (bordes)', 'Passa-baixa deixa só frequências abaixo do corte (desfoque); passa-alta só as de cima (bordas)', '低通只保留低于截止频率的部分（模糊），高通只保留高于它的部分（提取轮廓）'),
  gj12: L5('スペクトルの見方', 'Reading the spectrum', 'Cómo leer el espectro', 'Como ler o espectro', '如何看频谱'),
  gj12d: L5('中心が直流（平均の明るさ）、外へ行くほど細かい模様。中心を通る明るい線は、画像の中のまっすぐな輪郭と直角の向きに出る', 'The centre is DC (average brightness), further out = finer patterns. Bright lines through the centre are perpendicular to straight edges in the picture', 'El centro es DC (brillo medio); hacia fuera, patrones más finos. Las líneas brillantes son perpendiculares a los bordes rectos', 'O centro é DC (brilho médio); para fora, padrões mais finos. Linhas brilhantes são perpendiculares às bordas retas', '中心是直流（平均亮度），越往外花纹越细。穿过中心的亮线与图中直线轮廓垂直'),
  jChip0: L5('RGB→YCbCr', 'RGB→YCbCr', 'RGB→YCbCr', 'RGB→YCbCr', 'RGB→YCbCr'),
  jtJ: L5('強い成分を1%だけ残しても形は残る', 'Keep only the strongest 1% — the shape survives', 'Solo el 1% más fuerte: la forma sobrevive', 'Só o 1% mais forte: a forma sobrevive', '只保留最强的 1%，形状仍在'),
};

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T } = api;
  const fill = api.fill;
  const P = { step: 0, mode: 'jpeg', q: 75, k: 10, sub: 2, filt: 'top', pct: 5, rad: 24 };
  let src = null, blk = null, last = null, hov = -1;
  const pctOf = (v) => Math.pow(10, v / 1000 * 3 - 1); // 0.1% .. 100%
  const vPct = (p) => Math.round((Math.log10(p) + 1) / 3 * 1000);
  function fmtPct(v) { const p = pctOf(v); return (p < 1 ? p.toFixed(2) : p < 10 ? p.toFixed(1) : p.toFixed(0)) + '%'; }
  const SUBS = ['4:4:4', '4:2:2', '4:2:0'];
  view.innerHTML = `
    ${stepBar('jSteps', ['lj1', 'lj2', 'lj3', 'lj4', 'lj5'])}
    <div class="lrow">
      <button class="btn" type="button" id="jFour"><span data-i="ljFourier"></span></button>
      <button class="btn" type="button" id="jPat"><span data-i="ljPattern"></span></button>
      <button class="btn" type="button" id="jPick"><span data-i="ljPick"></span></button>
      <input type="file" id="jFile" accept="image/*" hidden>
    </div>
    <div class="pipe" id="jPipe" aria-hidden="true"><span data-c="0" data-i="jChip0"></span>›<span data-c="1" id="jPipeSub">4:2:0</span>›<span data-c="2">DCT</span>›<span data-c="3" data-i="lj3"></span>›<span data-c="4" data-i="lj4"></span></div>
    <div class="figs">
      <figure><canvas id="jOrig"></canvas><figcaption><b data-i="ljOrig"></b></figcaption></figure>
      <figure><canvas id="jRes" style="cursor:crosshair"></canvas><figcaption><b id="jResT" data-i="ljRes"></b></figcaption></figure>
      <figure id="jThird"><canvas id="jAux"></canvas><figcaption><b id="jAuxT" data-i="ljDiff"></b></figcaption></figure>
    </div>
    <div class="kv" id="jStats"></div>
    <figure id="jChan"><figcaption><b data-i="jChan"></b></figcaption>
      <div class="figs"><canvas id="jCY" class="px"></canvas><canvas id="jCB" class="px"></canvas><canvas id="jCR" class="px"></canvas></div></figure>
    <figure id="jBlk" hidden><figcaption><b data-i="ljBlock"></b><span data-i="jTap"></span></figcaption>
      <div class="figs" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">
        <div><canvas id="jB1" class="px" width="8" height="8"></canvas><small data-i="ljBOrig"></small></div>
        <div><canvas id="jB2" width="192" height="192"></canvas><small data-i="ljBCoef"></small></div>
        <div><canvas id="jB3" class="px" width="8" height="8"></canvas><small data-i="ljBRes"></small></div>
        <div><canvas id="jB4" width="232" height="232"></canvas><small data-i="ljBasis"></small></div>
      </div>
      <small data-i="jHover"></small>
      <output id="jInfo" class="zz" style="max-height:none"></output>
      <div id="jQGw" hidden><small data-i="jQt"></small><div class="qgrid" id="jQG"></div></div>
      <div id="jZZw" hidden><small data-i="jZz"></small><div class="zz" id="jZZ"></div></div>
    </figure>`;
  side.innerHTML = `
    <div class="lsec" id="jS0">
      <p class="expl" data-i-html="jx1"></p>
      <div class="fld"><div class="fh"><span class="lab2" data-i="jSub"></span></div>
        <div class="seg2" id="jSubS">${SUBS.map((t, i) => `<button type="button" data-v="${i}" aria-pressed="${i === P.sub}">${t}</button>`).join('')}</div></div>
      ${tryBox([['jtA', 'subOk'], ['jtB', 'subBad']])}
      ${glossary([['gj1', 'gj1d'], ['gj2', 'gj2d']])}
    </div>
    <div class="lsec" id="jS1" hidden>
      <p class="expl" data-i-html="jx2"></p>
      ${slider('jk', 'ljK', 1, 64, 1, P.k)}
      ${tryBox([['jtC', 'k1'], ['jtD', 'k6']])}
      ${glossary([['gj3', 'gj3d'], ['gj4', 'gj4d']])}
    </div>
    <div class="lsec" id="jS2" hidden>
      <p class="expl" data-i-html="jx3"></p>
      ${slider('jq', 'ljQ', 1, 100, 1, P.q)}
      ${tryBox([['jtE', 'q5'], ['jtF', 'mosq'], ['jtG', 'qcmp']])}
      ${glossary([['gj5', 'gj5d'], ['gj6', 'gj6d'], ['gj9', 'gj9d']])}
    </div>
    <div class="lsec" id="jS3" hidden>
      <p class="expl" data-i-html="jx4"></p>
      ${slider('jq3', 'ljQ', 1, 100, 1, P.q)}
      ${tryBox([['jtG', 'qcmp']])}
      ${glossary([['gj7', 'gj7d'], ['gj8', 'gj8d'], ['gj9', 'gj9d']])}
    </div>
    <div class="lsec" id="jS4" hidden>
      <p class="expl" data-i="ljExplF"></p>
      <div class="seg2" id="jFilt"><button type="button" data-v="top" aria-pressed="true"><span data-i="ljTop"></span></button><button type="button" data-v="low" aria-pressed="false"><span data-i="ljLow"></span></button><button type="button" data-v="high" aria-pressed="false"><span data-i="ljHigh"></span></button></div>
      <div id="jPctW">${slider('jp', 'ljPct', 0, 1000, 1, 600, v => fmtPct(v))}</div>
      <div id="jRadW" hidden>${slider('jr', 'ljRad', 1, 128, 1, P.rad)}</div>
      ${tryBox([['jtJ', 'top1'], ['jtH', 'low'], ['jtI', 'high']])}
      ${glossary([['gj10', 'gj10d'], ['gj11', 'gj11d'], ['gj12', 'gj12d']])}
    </div>
    <p class="note" data-i="ljNote"></p>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);
  P.pct = pctOf(600);

  // ---------- sources
  function setSource(img) {
    const fit = P.mode === 'fft' ? 256 : 320;
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    if (P.mode === 'fft') {
      c.width = c.height = 256;
      const s = Math.max(256 / img.width, 256 / img.height);
      x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
      x.drawImage(img, (256 - img.width * s) / 2, (256 - img.height * s) / 2, img.width * s, img.height * s);
    } else {
      const s = Math.min(1, fit / Math.max(img.width, img.height));
      c.width = Math.max(16, Math.ceil(img.width * s / 16) * 16); c.height = Math.max(16, Math.ceil(img.height * s / 16) * 16);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, img.width * s, img.height * s);
    }
    src = { img, c, d: x.getImageData(0, 0, c.width, c.height) };
    for (const id of ['jOrig', 'jRes', 'jAux', 'jCY', 'jCB', 'jCR']) { const k = $(id); k.width = c.width; k.height = c.height; }
    $('jOrig').getContext('2d').putImageData(src.d, 0, 0);
    // start on the busiest tile near the middle, so the inspector shows something interesting
    const D = src.d.data, W = c.width; let best = -1;
    blk = { bx: Math.floor(c.width / 16), by: Math.floor(c.height / 16) };
    for (let by = 0; by < c.height / 8; by++) for (let bx = 0; bx < W / 8; bx++) {
      let s = 0, s2 = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = ((by * 8 + y) * W + bx * 8 + x) * 4, v = .299 * D[o] + .587 * D[o + 1] + .114 * D[o + 2]; s += v; s2 += v * v; }
      const dx = (bx + .5) / (W / 8) - .5, dy = (by + .5) / (c.height / 8) - .5, sc = (s2 / 64 - (s / 64) ** 2) * (1 - 1.6 * (dx * dx + dy * dy));
      if (sc > best) { best = sc; blk = { bx, by }; }
    }
    run();
  }
  function pattern() {
    const c = document.createElement('canvas'); c.width = c.height = 320;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 320);
    for (let i = 0; i < 160; i++) { const f = 1 + i / 12; x.fillStyle = `rgba(0,0,0,${.5 + .5 * Math.sin(i * f * .35)})`; x.fillRect(i * 2, 0, 2, 110); }
    x.fillStyle = '#e63946'; x.beginPath(); x.arc(80, 200, 50, 0, 7); x.fill();
    x.fillStyle = '#1d4ed8'; x.fillRect(150, 150, 110, 100);
    x.fillStyle = '#d00'; x.font = 'bold 54px serif'; x.fillText('Aa字', 150, 305);
    for (let r = 0; r < 40; r += 4) { x.strokeStyle = '#2a9d8f'; x.lineWidth = 2; x.beginPath(); x.arc(270, 60 + 0, r, 0, 7); x.stroke(); }
    setSource(c);
  }
  const load = (u) => { const i = new Image(); i.onload = () => setSource(i); i.onerror = () => api.toast(T('errImg')); i.src = u; };

  // ---------- JPEG
  function qTable(base, q) { const s = q < 50 ? 5000 / q : 200 - 2 * q; return base.map(v => Math.max(1, Math.min(255, Math.floor((v * s + 50) / 100)))); }
  function cat(v) { v = Math.abs(v); let n = 0; while (v) { n++; v >>= 1; } return n; }
  function codePlane(pl, w, h, qt, keep, stats, inspect) {
    const out = new Float64Array(w * h), b = new Float64Array(64), t = new Float64Array(64), co = new Float64Array(64);
    let prevDC = 0;
    for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) b[y * 8 + x] = pl[(by + y) * w + bx + x] - 128;
      // 2D DCT: co = C b C^T
      for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) { let s = 0; for (let y = 0; y < 8; y++) s += C8[u * 8 + y] * b[y * 8 + x]; t[u * 8 + x] = s; }
      for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let x = 0; x < 8; x++) s += t[u * 8 + x] * C8[v * 8 + x]; co[u * 8 + v] = s; }
      const me = inspect && inspect.bx * 8 === bx && inspect.by * 8 === by;
      const raw = me ? Float64Array.from(co) : null, qi = me ? new Int32Array(64) : null, b0 = stats.bits;
      let run = 0, last = 0;
      for (let z = 0; z < 64; z++) {
        const i = ZZ[z];
        let qv;
        if (keep) qv = z < keep ? Math.round(co[i]) : 0; else qv = Math.round(co[i] / qt[i]);
        if (qi) qi[i] = qv;
        co[i] = keep ? qv : qv * qt[i];
        if (z === 0) { stats.bits += 3 + cat(qv - prevDC); prevDC = qv; stats.nz++; continue; }
        if (qv) { stats.bits += 4 + cat(qv) + Math.floor(run / 16) * 11; run = 0; last = z; stats.nz++; } else run++;
      }
      if (last < 63) stats.bits += 4;
      stats.total += 64;
      if (me) { inspect.raw = raw; inspect.q = Float64Array.from(co); inspect.qi = qi; inspect.bits = stats.bits - b0; inspect.qt = qt; }
      // inverse: b = C^T co C
      for (let y = 0; y < 8; y++) for (let v = 0; v < 8; v++) { let s = 0; for (let u = 0; u < 8; u++) s += C8[u * 8 + y] * co[u * 8 + v]; t[y * 8 + v] = s; }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let v = 0; v < 8; v++) s += t[y * 8 + v] * C8[v * 8 + x]; out[(by + y) * w + bx + x] = s + 128; }
    }
    return out;
  }
  function jpeg() {
    const { c, d } = src, w = c.width, h = c.height, n = w * h, D = d.data;
    const Y = new Float64Array(n), Cb = new Float64Array(n), Cr = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const r = D[4 * i], g = D[4 * i + 1], b = D[4 * i + 2];
      Y[i] = .299 * r + .587 * g + .114 * b; Cb[i] = 128 - .168736 * r - .331264 * g + .5 * b; Cr[i] = 128 + .5 * r - .418688 * g - .081312 * b;
    }
    const keep = P.mode === 'keep' ? P.k : 0, sub = keep ? 0 : P.sub, stats = { bits: 0, nz: 0, total: 0 };
    const insp = { bx: blk.bx, by: blk.by };
    const Yr = codePlane(Y, w, h, qTable(QL, P.q), keep, stats, insp);
    const sx = sub ? 2 : 1, sy = sub === 2 ? 2 : 1, cw = w / sx, ch = h / sy;
    let cb = Cb, cr = Cr;
    if (sub) {
      cb = new Float64Array(cw * ch); cr = new Float64Array(cw * ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        let a = 0, e = 0;
        for (let j = 0; j < sy; j++) for (let k = 0; k < sx; k++) { const i = (y * sy + j) * w + x * sx + k; a += Cb[i]; e += Cr[i]; }
        cb[y * cw + x] = a / (sx * sy); cr[y * cw + x] = e / (sx * sy);
      }
    }
    const qc = qTable(QC, P.q);
    const Cbr = codePlane(cb, cw, ch, qc, keep, stats), Crr = codePlane(cr, cw, ch, qc, keep, stats);
    const out = new ImageData(w, h), O = out.data;
    let se = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = ((y / sy) | 0) * cw + ((x / sx) | 0), yy = Yr[i], u = Cbr[j] - 128, v = Crr[j] - 128;
      const r = yy + 1.402 * v, g = yy - .344136 * u - .714136 * v, b = yy + 1.772 * u;
      O[4 * i] = r; O[4 * i + 1] = g; O[4 * i + 2] = b; O[4 * i + 3] = 255;
      se += (O[4 * i] - D[4 * i]) ** 2 + (O[4 * i + 1] - D[4 * i + 1]) ** 2 + (O[4 * i + 2] - D[4 * i + 2]) ** 2;
    }
    if (P.step === 0) {
      // the three channels as the decoder sees them (colour planes at their reduced resolution)
      const put = (id, f) => { const im = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 4, v = f(i, ((y / sy) | 0) * cw + ((x / sx) | 0)); im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 255; } $(id).getContext('2d').putImageData(im, 0, 0); };
      put('jCY', (i) => [Yr[i], Yr[i], Yr[i]]);
      put('jCB', (i, j) => { const u = (Cbr[j] - 128) * 1.6; return [128 - .344136 * u, 128 - .344136 * u, 128 + 1.772 * u]; });
      put('jCR', (i, j) => { const v = (Crr[j] - 128) * 1.6; return [128 + 1.402 * v, 128 - .714136 * v, 128]; });
    }
    const bytes = stats.bits / 8 + 620, raw = n * 3;
    showResult(out, se / (n * 3), [
      ['ljSize', fmtBytes(bytes)], ['ljRatio', (bytes / raw * 100).toFixed(1) + '%'], ['jBpp', (bytes * 8 / n).toFixed(2) + ' / 24'],
      keep ? ['ljKept', (stats.nz / stats.total * 100).toFixed(1) + '%'] : ['jZero', ((1 - stats.nz / stats.total) * 100).toFixed(1) + '%'],
    ]);
    last = { Y, w, insp };
    drawBlock();
  }
  function fmtBytes(b) { return b < 1024 ? Math.round(b) + ' B' : (b / 1024).toFixed(1) + ' KB'; }
  function drawBlock() {
    if (!last || !last.insp.raw || P.step === 0 || P.step === 4) return;
    const { Y, w, insp } = last;
    const put = (id, f) => { const x = $(id).getContext('2d'), im = x.createImageData(8, 8); for (let i = 0; i < 64; i++) { const v = f(i); im.data.set(v, i * 4); } x.putImageData(im, 0, 0); };
    put('jB1', i => { const v = Y[(insp.by * 8 + (i >> 3)) * w + insp.bx * 8 + (i & 7)]; return [v, v, v, 255]; });
    // coefficient map: colour = size of the DCT term, dark = rounded to zero
    let mx = 1; for (let i = 1; i < 64; i++) mx = Math.max(mx, Math.abs(insp.raw[i]));
    const g = $('jB2').getContext('2d'), C = 24;
    g.clearRect(0, 0, 192, 192);
    for (let i = 0; i < 64; i++) {
      const k = Math.min(255, Math.round(Math.sqrt(Math.min(1, Math.abs(insp.raw[i]) / mx)) * 255)), dead = insp.qi[i] === 0, f = dead ? .28 : 1;
      g.fillStyle = `rgb(${CMAP[k * 3] * f},${CMAP[k * 3 + 1] * f},${CMAP[k * 3 + 2] * f})`;
      g.fillRect((i & 7) * C, (i >> 3) * C, C - 1, C - 1);
    }
    if (P.step === 2) {
      g.font = '600 10px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 64; i++) { const v = insp.qi[i]; g.fillStyle = v ? '#fff' : 'rgba(255,255,255,.35)'; g.fillText(String(v), (i & 7) * C + C / 2, (i >> 3) * C + C / 2 + .5); }
    }
    if (P.step === 3 || P.step === 1) {
      let lz = 0; for (let z = 0; z < 64; z++) if (insp.qi[ZZ[z]]) lz = z;
      const pt = (z) => [(ZZ[z] & 7) * C + C / 2, (ZZ[z] >> 3) * C + C / 2];
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); for (let z = 0; z < 64; z++) g[z ? 'lineTo' : 'moveTo'](...pt(z)); g.stroke();
      g.lineWidth = 2.5; g.strokeStyle = '#ffe28a'; g.beginPath(); for (let z = 0; z <= lz; z++) g[z ? 'lineTo' : 'moveTo'](...pt(z)); g.stroke();
      if (lz < 63) { const [x, y] = pt(lz + 1); g.fillStyle = '#ffe28a'; g.font = '700 9px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EOB', x, y); }
    }
    if (hov >= 0) { g.strokeStyle = '#7fdcc4'; g.lineWidth = 2; g.strokeRect((hov & 7) * C + 1, (hov >> 3) * C + 1, C - 3, C - 3); }
    // rebuilt tile from kept terms
    const rb = new Float64Array(64);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) s += C8[u * 8 + y] * insp.q[u * 8 + v] * C8[v * 8 + x]; rb[y * 8 + x] = s + 128; }
    put('jB3', i => [rb[i], rb[i], rb[i], 255]);
    const bx = $('jB4').getContext('2d'); bx.fillStyle = '#0f1c17'; bx.fillRect(0, 0, 232, 232);
    const im = bx.createImageData(24, 24);
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) {
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const gv = 128 + 900 * C8[u * 8 + Math.floor(y / 3)] * C8[v * 8 + Math.floor(x / 3)]; const o = (y * 24 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = gv; im.data[o + 3] = 255; }
      bx.putImageData(im, 4 + v * 28.5, 4 + u * 28.5);
      if (insp.qi[u * 8 + v] !== 0) { bx.strokeStyle = '#ffe28a'; bx.lineWidth = 2; bx.strokeRect(3 + v * 28.5, 3 + u * 28.5, 26, 26); }
      else { bx.fillStyle = 'rgba(15,28,23,.6)'; bx.fillRect(4 + v * 28.5, 4 + u * 28.5, 24, 24); }
    }
    if (hov >= 0) { bx.strokeStyle = '#7fdcc4'; bx.lineWidth = 3; bx.strokeRect(2 + (hov & 7) * 28.5, 2 + (hov >> 3) * 28.5, 28, 28); }
    // mark the tile on the result
    const rx = $('jRes').getContext('2d'); rx.strokeStyle = '#ffe28a'; rx.lineWidth = 1.5; rx.strokeRect(insp.bx * 8 - .5, insp.by * 8 - .5, 9, 9);
    info();
    if (P.step === 2) {
      const qt = insp.qt; let qm = 1; for (const v of qt) qm = Math.max(qm, v);
      $('jQG').innerHTML = qt.map((v, i) => { const k = Math.round(Math.sqrt(v / qm) * 220) + 30; return `<span style="background:rgb(${CMAP[k * 3]},${CMAP[k * 3 + 1]},${CMAP[k * 3 + 2]});${k < 120 ? 'color:#fff' : ''}${i === hov ? ';outline:2px solid #7fdcc4' : ''}">${v}</span>`; }).join('');
    }
    if (P.step === 3) {
      const seq = [], pairs = []; let run = 0, lz = 0;
      for (let z = 0; z < 64; z++) if (insp.qi[ZZ[z]]) lz = z;
      for (let z = 0; z < 64; z++) {
        const v = insp.qi[ZZ[z]];
        if (z <= lz) seq.push(v ? `<b>${v}</b>` : '0');
        if (z === 0) { pairs.push(`DC <b>${v}</b>`); continue; }
        if (z > lz) break;
        if (!v) { run++; continue; }
        while (run > 15) { pairs.push('(15,0)'); run -= 16; }
        pairs.push(`(${run},<b>${v}</b>)`); run = 0;
      }
      if (lz < 63) { seq.push(`0×${63 - lz}`); pairs.push('<b>EOB</b>'); }
      $('jZZ').innerHTML = `${seq.join(' ')}<br>→ ${pairs.join(' ')}<br>${T('jBits')}: <b>${insp.bits}</b> bit (${T('ljOrig')}: 512 bit)`;
    }
  }
  function info() {
    const o = $('jInfo'), insp = last && last.insp;
    if (!insp || !insp.raw || hov < 0) { o.textContent = ''; o.hidden = true; return; }
    const u = hov >> 3, v = hov & 7, raw = insp.raw[hov], qi = insp.qi[hov];
    o.hidden = false;
    o.innerHTML = `(${u}, ${v})${hov === 0 ? ' DC' : ' AC'} · DCT <b>${raw.toFixed(1)}</b>${P.mode === 'keep' ? '' : ` ÷ ${insp.qt[hov]}`} → <b>${qi}</b>`;
  }
  function hover(cv, cell) {
    const f = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * cv.width, y = (e.clientY - r.top) / r.height * cv.height; const c = Math.min(7, Math.max(0, Math.floor(x / cell))), rr = Math.min(7, Math.max(0, Math.floor(y / cell))); const h = rr * 8 + c; if (h !== hov) { hov = h; drawBlock(); } };
    cv.addEventListener('pointermove', f); cv.addEventListener('pointerdown', f);
  }
  hover($('jB2'), 24); hover($('jB4'), 28.5);

  // ---------- 2D FFT
  function fft2(re, im, n, inv) {
    const rr = new Float64Array(n), ii = new Float64Array(n);
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { rr[x] = re[y * n + x]; ii[x] = im[y * n + x]; } fft(rr, ii, inv); for (let x = 0; x < n; x++) { re[y * n + x] = rr[x]; im[y * n + x] = ii[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { rr[y] = re[y * n + x]; ii[y] = im[y * n + x]; } fft(rr, ii, inv); for (let y = 0; y < n; y++) { re[y * n + x] = rr[y]; im[y * n + x] = ii[y]; } }
  }
  function fftMode() {
    const n = 256, N2 = n * n, D = src.d.data, out = new ImageData(n, n), O = out.data;
    const keep = new Uint8Array(N2), fq = (k) => (k < n / 2 ? k : k - n);
    const chans = [0, 1, 2].map(c => { const re = new Float64Array(N2), im = new Float64Array(N2); for (let i = 0; i < N2; i++) re[i] = D[4 * i + c]; fft2(re, im, n, false); return [re, im]; });
    const mag = new Float64Array(N2);
    for (let i = 0; i < N2; i++) for (const [re, im] of chans) mag[i] += Math.hypot(re[i], im[i]);
    if (P.filt === 'top') {
      const sorted = Float64Array.from(mag).sort(), cut = sorted[Math.max(0, Math.min(N2 - 1, Math.floor(N2 * (1 - P.pct / 100))))];
      for (let i = 0; i < N2; i++) keep[i] = mag[i] >= cut ? 1 : 0;
    } else {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(fq(x), fq(y)); keep[y * n + x] = P.filt === 'low' ? (r <= P.rad ? 1 : 0) : (r > P.rad ? 1 : 0); }
    }
    let kept = 0; for (let i = 0; i < N2; i++) kept += keep[i];
    let se = 0;
    chans.forEach(([re, im], c) => {
      for (let i = 0; i < N2; i++) if (!keep[i]) { re[i] = 0; im[i] = 0; }
      fft2(re, im, n, true);
      for (let i = 0; i < N2; i++) { const v = re[i] / N2 + (P.filt === 'high' ? 128 : 0); O[4 * i + c] = v; se += (O[4 * i + c] - D[4 * i + c]) ** 2; }
    });
    for (let i = 0; i < N2; i++) O[4 * i + 3] = 255;
    showResult(out, se / (N2 * 3), [['ljKept', (kept / N2 * 100).toFixed(2) + '%']]);
    // spectrum picture (shifted so low frequencies are in the middle)
    const sp = new ImageData(n, n), S2 = sp.data;
    let mx = 0; for (let i = 0; i < N2; i++) mx = Math.max(mx, Math.log1p(mag[i]));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const sx = (x + n / 2) % n, sy = (y + n / 2) % n, i = sy * n + sx, o = (y * n + x) * 4;
      const k = Math.round(Math.pow(Math.log1p(mag[i]) / mx, 1.6) * 255), f = keep[i] ? 1 : .18;
      S2[o] = CMAP[k * 3] * f; S2[o + 1] = CMAP[k * 3 + 1] * f; S2[o + 2] = CMAP[k * 3 + 2] * f; S2[o + 3] = 255;
    }
    const ax = $('jAux').getContext('2d');
    ax.putImageData(sp, 0, 0);
    if (P.filt !== 'top') { ax.strokeStyle = '#7fdcc4'; ax.lineWidth = 1.5; ax.setLineDash([4, 3]); ax.beginPath(); ax.arc(n / 2, n / 2, P.rad, 0, 7); ax.stroke(); ax.setLineDash([]); }
  }

  function showResult(img, mse, rows) {
    $('jRes').getContext('2d').putImageData(img, 0, 0);
    if (P.mode !== 'fft') {
      const d = new ImageData(img.width, img.height), a = src.d.data, b = img.data;
      for (let i = 0; i < a.length; i += 4) { for (let c = 0; c < 3; c++) d.data[i + c] = Math.min(255, Math.abs(a[i + c] - b[i + c]) * 4); d.data[i + 3] = 255; }
      $('jAux').getContext('2d').putImageData(d, 0, 0);
    }
    const psnr = mse > 0 ? 10 * Math.log10(255 * 255 / mse) : Infinity;
    rows.push(['ljPsnr', isFinite(psnr) ? psnr.toFixed(1) + ' dB' : '∞']);
    $('jStats').innerHTML = rows.map(([k, v]) => `<span>${T(k)}</span><b>${v}</b>`).join('');
  }
  let pend = 0;
  function run() { if (!src) return; cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { if (P.mode === 'fft') fftMode(); else jpeg(); }); }
  function setMode(m) {
    const was = P.mode; P.mode = m;
    $('jResT').dataset.i = m === 'fft' ? 'ljResF' : 'ljRes'; $('jResT').textContent = T($('jResT').dataset.i);
    $('jAuxT').dataset.i = m === 'fft' ? 'ljSpec' : 'ljDiff'; $('jAuxT').textContent = T($('jAuxT').dataset.i);
    if ((was === 'fft') !== (m === 'fft') && src) setSource(src.img); else run();
  }
  function setStep(i) {
    P.step = i; hov = -1;
    for (let k = 0; k < 5; k++) $('jS' + k).hidden = k !== i;
    $('jChan').hidden = i !== 0; $('jBlk').hidden = i === 0 || i === 4;
    $('jQGw').hidden = i !== 2; $('jZZw').hidden = i !== 3; $('jPipe').hidden = i === 4;
    const on = [[0, 1], [2], [3], [4]][i] || [];
    view.querySelectorAll('#jPipe span').forEach(s => s.classList.toggle('on', on.includes(+s.dataset.c)));
    setMode(i === 4 ? 'fft' : i === 1 ? 'keep' : 'jpeg');
  }

  // ---------- wiring
  const setR = (id, v) => { const r = $(id); r.value = v; r.dispatchEvent(new Event('input')); };
  const subBtn = (v) => side.querySelector(`#jSubS [data-v="${v}"]`).click();
  const filtBtn = (v) => side.querySelector(`#jFilt [data-v="${v}"]`).click();
  const pickStep = bindSteps(view, 'jSteps', setStep);
  segButtons(side, '#jSubS button', v => { P.sub = +v; $('jPipeSub').textContent = SUBS[P.sub]; run(); });
  segButtons(side, '#jFilt button', v => { P.filt = v; $('jPctW').hidden = v !== 'top'; $('jRadW').hidden = v === 'top'; run(); });
  const setQ = (v) => { P.q = v; for (const id of ['jq', 'jq3']) { const r = $(id); if (+r.value !== v) { r.value = v; $('o_' + id).value = v; fill(r); } } run(); };
  bindSlider(side, 'jq', null, setQ, fill);
  bindSlider(side, 'jq3', null, setQ, fill);
  bindSlider(side, 'jk', null, v => { P.k = v; run(); }, fill);
  bindSlider(side, 'jp', fmtPct, v => { P.pct = pctOf(v); run(); }, fill);
  bindSlider(side, 'jr', null, v => { P.rad = v; run(); }, fill);
  $('jPick').onclick = () => $('jFile').click();
  $('jFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f); load(u); };
  $('jFour').onclick = () => load('/assets/fourier.jpg');
  $('jPat').onclick = pattern;
  $('jRes').addEventListener('click', (e) => {
    if (P.mode === 'fft' || !src) return;
    const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * src.c.width, y = (e.clientY - r.top) / r.height * src.c.height;
    blk = { bx: Math.min(src.c.width / 8 - 1, Math.floor(x / 8)), by: Math.min(src.c.height / 8 - 1, Math.floor(y / 8)) };
    if (P.step === 0) pickStep(1); else run();
  });
  const TRY = {
    subOk: () => { load('/assets/fourier.jpg'); subBtn(2); setQ(95); },
    subBad: () => { pattern(); subBtn(2); setQ(95); },
    k1: () => setR('jk', 1),
    k6: () => setR('jk', 6),
    q5: () => setR('jq', 5),
    mosq: () => { pattern(); setR('jq', 20); },
    qcmp: () => setQ(P.q === 90 ? 30 : 90),
    top1: () => { filtBtn('top'); setR('jp', vPct(1)); },
    low: () => { filtBtn('low'); setR('jr', 16); },
    high: () => { filtBtn('high'); setR('jr', 16); },
  };
  side.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => TRY[b.dataset.try](); });
  $('jInfo').hidden = true;
  setStep(0);
  load('/assets/fourier.jpg');
  return { destroy() { cancelAnimationFrame(pend); } };
}
