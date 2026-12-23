// Bonus lab: the same signal seen through four classic frequency analyses, one step at a time.
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons, stepBar, bindSteps, glossary, tryBox } from './lab.js';

const N = 1024, FS = 1024; // 1 second at 1024 samples/s
const FMAX = 160;
const L5 = (ja, en, es, pt, zh) => [ja, en, es, pt, zh];
const STR = {
  an1: L5('フーリエ変換', 'Fourier transform', 'Transformada de Fourier', 'Transformada de Fourier', '傅里叶变换'),
  an2: L5('短時間フーリエ（STFT）', 'Short-time Fourier (STFT)', 'Fourier de tiempo corto (STFT)', 'Fourier de tempo curto (STFT)', '短时傅里叶（STFT）'),
  an3: L5('ウェーブレット', 'Wavelet', 'Ondícula', 'Wavelet', '小波'),
  an4: L5('ラプラス変換', 'Laplace transform', 'Transformada de Laplace', 'Transformada de Laplace', '拉普拉斯变换'),
  anSig: L5('信号', 'Signal', 'Señal', 'Sinal', '信号'),
  sChirp: L5('だんだん高く', 'Rising tone', 'Tono creciente', 'Tom crescente', '逐渐升高'),
  sTones: L5('途中で変わる', 'Changes midway', 'Cambia a mitad', 'Muda no meio', '中途变化'),
  sNear: L5('近い2つの音（40 Hz と 47.5 Hz）', 'Two close tones (40 & 47.5 Hz)', 'Dos tonos cercanos (40 y 47,5 Hz)', 'Dois tons próximos (40 e 47,5 Hz)', '两个相近的音（40 和 47.5 Hz）'),
  sDamp: L5('減衰する振動', 'Fading ring', 'Oscilación amortiguada', 'Oscilação amortecida', '衰减振动'),
  sClick: L5('クリック音入り', 'With clicks', 'Con clics', 'Com cliques', '带咔哒声'),
  sDraw: L5('自分で描く', 'Draw your own', 'Dibuja la tuya', 'Desenhe o seu', '自己画'),
  anNoise: L5('ノイズを足す', 'Add noise', 'Añadir ruido', 'Adicionar ruído', '加入噪声'),
  anDrawH: L5('上のグラフをなぞると信号を描けます', 'Drag on the graph above to draw a signal', 'Arrastra sobre la gráfica para dibujar la señal', 'Arraste no gráfico acima para desenhar o sinal', '在上方图表上拖动即可画出信号'),
  anSigT: L5('信号（1秒間・1秒に1024回測定）', 'Signal (1 s, 1024 samples per second)', 'Señal (1 s, 1024 muestras por segundo)', 'Sinal (1 s, 1024 amostras por segundo)', '信号（1 秒，每秒采样 1024 次）'),
  anResT: L5('解析結果', 'Result', 'Resultado', 'Resultado', '分析结果'),
  anHover: L5('グラフにマウスを乗せる（タップする）と値を読めます', 'Hover (or tap) the graph to read values', 'Pasa el ratón (o toca) la gráfica para leer valores', 'Passe o mouse (ou toque) no gráfico para ler valores', '把鼠标移到图上（或点击）即可读取数值'),
  nx1: L5('フーリエ変換は、信号を「いろいろな周波数のサイン波の足し算」に分けて、どの<b class="tm">周波数</b>がどれだけ強いか（<b class="tm">スペクトル</b>）を求めます。測れるのは<b class="tm">サンプリング周波数</b>の半分（<b class="tm">ナイキスト周波数</b>）まで。観測時間を T 秒にすると、見分けられる細かさ（<b class="tm">周波数分解能</b>）は約 1/T Hz です。信号を途中で切り取ると、切り口の段差のせいで山の裾が広がる<b class="tm">スペクトル漏れ</b>が起きます。端をなめらかに絞る<b class="tm">窓関数</b>で漏れは減りますが、山（<b class="tm">メインローブ</b>）は少し太ります。',
    'The Fourier transform splits a signal into a sum of sine waves and tells how strong each <b class="tm">frequency</b> is (the <b class="tm">spectrum</b>). You can measure up to half the <b class="tm">sample rate</b> (the <b class="tm">Nyquist frequency</b>). Watching for T seconds gives a <b class="tm">frequency resolution</b> of about 1/T Hz. Cutting the signal creates a jump at the edges that smears each peak (<b class="tm">spectral leakage</b>). A <b class="tm">window function</b> fades the edges and reduces leakage, at the cost of a wider peak (<b class="tm">main lobe</b>).',
    'La transformada de Fourier divide una señal en una suma de senos y dice qué tan fuerte es cada <b class="tm">frecuencia</b> (el <b class="tm">espectro</b>). Se mide hasta la mitad de la <b class="tm">frecuencia de muestreo</b> (la <b class="tm">frecuencia de Nyquist</b>). Observar T segundos da una <b class="tm">resolución en frecuencia</b> de unos 1/T Hz. Cortar la señal crea un salto en los bordes que ensancha cada pico (<b class="tm">fuga espectral</b>). Una <b class="tm">función ventana</b> suaviza los bordes y reduce la fuga, a costa de un pico más ancho (<b class="tm">lóbulo principal</b>).',
    'A transformada de Fourier divide um sinal em uma soma de senos e diz quão forte é cada <b class="tm">frequência</b> (o <b class="tm">espectro</b>). Mede-se até metade da <b class="tm">taxa de amostragem</b> (a <b class="tm">frequência de Nyquist</b>). Observar T segundos dá uma <b class="tm">resolução em frequência</b> de cerca de 1/T Hz. Cortar o sinal cria um salto nas bordas que espalha cada pico (<b class="tm">vazamento espectral</b>). Uma <b class="tm">função janela</b> suaviza as bordas e reduz o vazamento, ao custo de um pico mais largo (<b class="tm">lóbulo principal</b>).',
    '傅里叶变换把信号分解成"各种频率的正弦波之和"，求出每个<b class="tm">频率</b>有多强（<b class="tm">频谱</b>）。能测到的上限是<b class="tm">采样频率</b>的一半（<b class="tm">奈奎斯特频率</b>）。观测 T 秒时，能分辨的精细程度（<b class="tm">频率分辨率</b>）约为 1/T Hz。把信号截断会在两端产生跳变，使峰的裾部展宽（<b class="tm">频谱泄漏</b>）。用平滑收窄两端的<b class="tm">窗函数</b>可以减少泄漏，但峰（<b class="tm">主瓣</b>）会稍微变宽。'),
  nx2: L5('短い<b class="tm">窓</b>を少しずつずらしながら（ずらす量＝<b class="tm">ホップ</b>、重なり＝<b class="tm">オーバーラップ</b>）フーリエ変換を繰り返し、横が時間・縦が周波数の地図（<b class="tm">スペクトログラム</b>）を作ります。窓が短いと「いつ」がくっきり（<b class="tm">時間分解能</b> Δt が小さい）、長いと「何Hz」がくっきり（Δf が小さい）。Δt×Δf はほぼ一定で、両方同時には細かくできません（<b class="tm">不確定性原理</b>）。音声認識や音楽アプリの多くはこの絵から始まります。',
    'Slide a short <b class="tm">window</b> along the signal (the step is the <b class="tm">hop</b>, the shared part is the <b class="tm">overlap</b>) and Fourier-transform each piece, giving a time × frequency map: the <b class="tm">spectrogram</b>. A short window sharpens <i>when</i> (small Δt, <b class="tm">time resolution</b>); a long one sharpens <i>which frequency</i> (small Δf). Δt × Δf stays about the same, so you cannot make both fine at once (the <b class="tm">uncertainty principle</b>). Speech recognition and music apps usually start from this picture.',
    'Se desliza una <b class="tm">ventana</b> corta por la señal (el paso es el <b class="tm">salto</b>, la parte compartida el <b class="tm">solapamiento</b>) y se aplica Fourier a cada trozo: un mapa tiempo × frecuencia, el <b class="tm">espectrograma</b>. Una ventana corta afina el <i>cuándo</i> (Δt pequeño, <b class="tm">resolución temporal</b>); una larga afina la <i>frecuencia</i> (Δf pequeño). Δt × Δf es casi constante: no se pueden afinar ambos (<b class="tm">principio de incertidumbre</b>).',
    'Desliza-se uma <b class="tm">janela</b> curta pelo sinal (o passo é o <b class="tm">salto</b>, a parte compartilhada a <b class="tm">sobreposição</b>) e aplica-se Fourier a cada pedaço: um mapa tempo × frequência, o <b class="tm">espectrograma</b>. Janela curta afina o <i>quando</i> (Δt pequeno, <b class="tm">resolução temporal</b>); longa afina a <i>frequência</i> (Δf pequeno). Δt × Δf é quase constante: não dá para afinar os dois (<b class="tm">princípio da incerteza</b>).',
    '用一个短<b class="tm">窗口</b>沿信号一点点滑动（每次移动量＝<b class="tm">跳步</b>，重叠部分＝<b class="tm">重叠</b>），对每一段做傅里叶变换，得到横轴时间、纵轴频率的地图（<b class="tm">频谱图</b>）。窗口短则"何时"清晰（<b class="tm">时间分辨率</b> Δt 小），窗口长则"多少 Hz"清晰（Δf 小）。Δt×Δf 基本不变，二者无法同时变细（<b class="tm">不确定性原理</b>）。语音识别和音乐应用大多从这张图开始。'),
  nx3: L5('<b class="tm">ウェーブレット変換</b>は、決まった形の小さな波（<b class="tm">マザーウェーブレット</b>、ここでは<b class="tm">モルレー</b>）を伸び縮み（<b class="tm">スケール</b>）させて信号に当てます。高い周波数は短い波、低い周波数は長い波で調べるので、周波数が高いほど時間がくっきりします（<b class="tm">定Q</b>）。結果の絵は<b class="tm">スカログラム</b>。白い線の外側は波が端からはみ出して信用できない領域（<b class="tm">影響円錐 COI</b>）です。波の山の数を増やすと周波数が鋭く、減らすと時間が鋭くなります。',
    'The <b class="tm">wavelet transform</b> slides a small fixed-shape wave (the <b class="tm">mother wavelet</b>, here a <b class="tm">Morlet</b>) along the signal, stretched or squeezed (the <b class="tm">scale</b>). High frequencies are probed with short waves and low ones with long waves, so time gets sharper as frequency rises (<b class="tm">constant Q</b>). The picture is a <b class="tm">scalogram</b>. Outside the white lines the wave sticks out past the ends and is unreliable (the <b class="tm">cone of influence, COI</b>). More cycles sharpen frequency; fewer sharpen time.',
    'La <b class="tm">transformada ondícula</b> desliza una onda pequeña de forma fija (la <b class="tm">ondícula madre</b>, aquí <b class="tm">Morlet</b>), estirada o comprimida (la <b class="tm">escala</b>). Las frecuencias altas se miran con ondas cortas y las bajas con largas, así el tiempo se afina al subir la frecuencia (<b class="tm">Q constante</b>). La imagen es un <b class="tm">escalograma</b>. Fuera de las líneas blancas la onda se sale de los bordes (<b class="tm">cono de influencia, COI</b>). Más ciclos afinan la frecuencia; menos, el tiempo.',
    'A <b class="tm">transformada wavelet</b> desliza uma pequena onda de forma fixa (a <b class="tm">wavelet mãe</b>, aqui <b class="tm">Morlet</b>), esticada ou comprimida (a <b class="tm">escala</b>). Frequências altas são vistas com ondas curtas e baixas com longas, então o tempo fica mais nítido conforme a frequência sobe (<b class="tm">Q constante</b>). A imagem é um <b class="tm">escalograma</b>. Fora das linhas brancas a onda sai das bordas (<b class="tm">cone de influência, COI</b>). Mais ciclos afinam a frequência; menos, o tempo.',
    '<b class="tm">小波变换</b>把形状固定的小波（<b class="tm">母小波</b>，这里用 <b class="tm">Morlet</b>）伸缩（<b class="tm">尺度</b>）后套到信号上。高频用短波、低频用长波来探测，所以频率越高时间越清晰（<b class="tm">恒 Q</b>）。结果图叫<b class="tm">尺度图</b>。白线外侧是小波伸出信号两端、不可信的区域（<b class="tm">影响锥 COI</b>）。增加波的周期数频率更锐利，减少则时间更锐利。'),
  nx4: L5('<b class="tm">ラプラス変換</b>は、フーリエ変換の周波数（縦軸 ω）に<b class="tm">減衰率 σ</b>（横軸）を加えた <b class="tm">s平面</b>（s = σ + iω）で信号を見ます。e<sup>−at</sup> で減衰する振動は、s = −a ± iω の位置に<b class="tm">極</b>（値が無限大になる点）を持ちます。極が左半分（σ&lt;0）にあれば揺れはおさまる＝<b class="tm">安定</b>、右半分なら増え続ける＝<b class="tm">不安定</b>。変換が値を持つのは極より右側（<b class="tm">収束領域 ROC</b>）だけで、σ=0 の縦線が ROC に入っていればフーリエ変換もできます。電気回路や制御（ロボット・ドローン）の設計で「安定かどうか」を調べるのに使われます。',
    'The <b class="tm">Laplace transform</b> looks at a signal on the <b class="tm">s-plane</b> (s = σ + iω): Fourier’s frequency axis ω (vertical) plus a <b class="tm">decay rate σ</b> (horizontal). A ring that fades like e<sup>−at</sup> has a <b class="tm">pole</b> (a point where the value blows up) at s = −a ± iω. Poles on the left (σ &lt; 0) mean the ringing dies out: <b class="tm">stable</b>; on the right it keeps growing: <b class="tm">unstable</b>. The transform exists only to the right of the poles (the <b class="tm">region of convergence, ROC</b>); if the line σ = 0 lies inside it, the Fourier transform exists too. Engineers use it to check that circuits and controllers (robots, drones) are stable.',
    'La <b class="tm">transformada de Laplace</b> mira la señal en el <b class="tm">plano s</b> (s = σ + iω): el eje de frecuencia ω de Fourier (vertical) más una <b class="tm">tasa de decaimiento σ</b> (horizontal). Una oscilación que se apaga como e<sup>−at</sup> tiene un <b class="tm">polo</b> en s = −a ± iω. Polos a la izquierda (σ &lt; 0): se apaga, <b class="tm">estable</b>; a la derecha crece: <b class="tm">inestable</b>. La transformada existe solo a la derecha de los polos (la <b class="tm">región de convergencia, ROC</b>); si σ = 0 está dentro, también existe la de Fourier.',
    'A <b class="tm">transformada de Laplace</b> vê o sinal no <b class="tm">plano s</b> (s = σ + iω): o eixo de frequência ω de Fourier (vertical) mais uma <b class="tm">taxa de decaimento σ</b> (horizontal). Uma oscilação que some como e<sup>−at</sup> tem um <b class="tm">polo</b> em s = −a ± iω. Polos à esquerda (σ &lt; 0): some, <b class="tm">estável</b>; à direita cresce: <b class="tm">instável</b>. A transformada existe só à direita dos polos (a <b class="tm">região de convergência, ROC</b>); se σ = 0 está dentro, a de Fourier também existe.',
    '<b class="tm">拉普拉斯变换</b>在 <b class="tm">s 平面</b>（s = σ + iω）上观察信号：傅里叶的频率轴 ω（纵轴）再加上<b class="tm">衰减率 σ</b>（横轴）。以 e<sup>−at</sup> 衰减的振动在 s = −a ± iω 处有<b class="tm">极点</b>（值变为无穷大的点）。极点在左半边（σ&lt;0）时振动会平息＝<b class="tm">稳定</b>，在右半边则不断增大＝<b class="tm">不稳定</b>。变换只在极点右侧有值（<b class="tm">收敛域 ROC</b>），若 σ=0 的竖线在 ROC 内，傅里叶变换也存在。常用于判断电路和控制系统（机器人、无人机）是否稳定。'),
  pWinF: L5('窓関数', 'Window function', 'Función ventana', 'Função janela', '窗函数'),
  wRect: L5('矩形（窓なし）', 'Rectangular (none)', 'Rectangular (ninguna)', 'Retangular (nenhuma)', '矩形（无窗）'),
  wHann: L5('ハン', 'Hann', 'Hann', 'Hann', '汉宁'),
  wHamm: L5('ハミング', 'Hamming', 'Hamming', 'Hamming', '汉明'),
  wBlack: L5('ブラックマン', 'Blackman', 'Blackman', 'Blackman', '布莱克曼'),
  pT: L5('観測時間 T', 'Observation time T', 'Tiempo de observación T', 'Tempo de observação T', '观测时间 T'),
  pDb: L5('dB（デシベル）表示：小さい成分も見える', 'dB (decibel) scale: see small parts too', 'Escala dB (decibelios): ver partes pequeñas', 'Escala dB (decibéis): ver partes pequenas', 'dB（分贝）显示：小成分也看得见'),
  pWin: L5('窓の長さ', 'Window length', 'Longitud de ventana', 'Tamanho da janela', '窗口长度'),
  pHop: L5('オーバーラップ（窓の重なり）', 'Overlap (shared part of windows)', 'Solapamiento', 'Sobreposição', '重叠（窗口重合部分）'),
  pCyc: L5('波の山の数（ω₀）', 'Cycles in the wave (ω₀)', 'Ciclos de la onda (ω₀)', 'Ciclos da onda (ω₀)', '波的周期数（ω₀）'),
  pA: L5('減衰率 a（マイナスだと増える）', 'Decay rate a (negative = grows)', 'Tasa de decaimiento a (negativa = crece)', 'Taxa de decaimento a (negativa = cresce)', '衰减率 a（负值则增大）'),
  pF: L5('振動の周波数 f', 'Ring frequency f', 'Frecuencia f', 'Frequência f', '振动频率 f'),
  kFs: L5('サンプリング周波数', 'Sample rate', 'Frecuencia de muestreo', 'Taxa de amostragem', '采样频率'),
  kNy: L5('ナイキスト周波数（測れる上限）', 'Nyquist frequency (upper limit)', 'Frecuencia de Nyquist (límite)', 'Frequência de Nyquist (limite)', '奈奎斯特频率（上限）'),
  kDf: L5('周波数分解能 Δf', 'Frequency resolution Δf', 'Resolución en frecuencia Δf', 'Resolução em frequência Δf', '频率分辨率 Δf'),
  kDt: L5('時間分解能 Δt', 'Time resolution Δt', 'Resolución temporal Δt', 'Resolução temporal Δt', '时间分辨率 Δt'),
  kML: L5('メインローブの幅', 'Main-lobe width', 'Ancho del lóbulo principal', 'Largura do lóbulo principal', '主瓣宽度'),
  kSL: L5('最大サイドローブ（漏れの大きさ）', 'Highest side lobe (leakage)', 'Lóbulo lateral máximo (fuga)', 'Maior lóbulo lateral (vazamento)', '最大旁瓣（泄漏大小）'),
  kPeak: L5('いちばん強い周波数', 'Strongest frequency', 'Frecuencia más fuerte', 'Frequência mais forte', '最强的频率'),
  kFrames: L5('窓の数（フレーム）', 'Windows (frames)', 'Ventanas (tramas)', 'Janelas (quadros)', '窗口数（帧）'),
  kHop: L5('ホップ（ずらす量）', 'Hop', 'Salto', 'Salto', '跳步'),
  kTF: L5('Δt × Δf', 'Δt × Δf', 'Δt × Δf', 'Δt × Δf', 'Δt × Δf'),
  kAt: L5('の波の長さ／周波数の幅', ': wave length / frequency width', ': duración / ancho en frecuencia', ': duração / largura em frequência', '：波长／频率宽度'),
  kPole: L5('極の位置 s', 'Pole at s', 'Polo en s', 'Polo em s', '极点位置 s'),
  kStab: L5('安定性', 'Stability', 'Estabilidad', 'Estabilidade', '稳定性'),
  kRoc: L5('収束領域 ROC', 'Region of convergence', 'Región de convergencia', 'Região de convergência', '收敛域 ROC'),
  stStable: L5('安定（揺れがおさまる）', 'Stable (dies out)', 'Estable (se apaga)', 'Estável (some)', '稳定（逐渐平息）'),
  stMarg: L5('安定限界（ずっと続く）', 'Marginal (keeps going)', 'Marginal (continúa)', 'Marginal (continua)', '临界稳定（一直持续）'),
  stUnst: L5('不安定（増え続ける）', 'Unstable (keeps growing)', 'Inestable (crece)', 'Instável (cresce)', '不稳定（不断增大）'),
  axTime: L5('時間 →', 'time →', 'tiempo →', 'tempo →', '时间 →'),
  axFreq: L5('周波数 →', 'frequency →', 'frecuencia →', 'frequência →', '频率 →'),
  axFreqU: L5('↑ 周波数', '↑ frequency', '↑ frecuencia', '↑ frequência', '↑ 频率'),
  axSigma: L5('σ（減衰率）→', 'σ (decay rate) →', 'σ (decaimiento) →', 'σ (decaimento) →', 'σ（衰减率）→'),
  axOmega: L5('↑ ω（周波数）', '↑ ω (frequency)', '↑ ω (frecuencia)', '↑ ω (frequência)', '↑ ω（频率）'),
  axDiv: L5('収束しない領域', 'does not converge', 'no converge', 'não converge', '不收敛区域'),
  axHere: L5('σ=0：フーリエ変換', 'σ = 0: Fourier', 'σ = 0: Fourier', 'σ = 0: Fourier', 'σ=0：傅里叶变换'),
  axPole: L5('極', 'pole', 'polo', 'polo', '极点'),
  t1a: L5('窓なしで山の裾が広がる（スペクトル漏れ）', 'No window: the peaks smear (leakage)', 'Sin ventana: los picos se ensanchan (fuga)', 'Sem janela: os picos se espalham (vazamento)', '无窗：峰的裾部展宽（频谱泄漏）'),
  t1b: L5('ハン窓で漏れが減る', 'A Hann window cuts the leakage', 'Una ventana Hann reduce la fuga', 'Uma janela Hann reduz o vazamento', '汉宁窗减少泄漏'),
  t1c: L5('観測を 0.125 秒にすると2つの山がくっつく', 'Watch only 0.125 s: the two peaks merge', 'Observa 0,125 s: los dos picos se juntan', 'Observe 0,125 s: os dois picos se juntam', '只观测 0.125 秒：两个峰合在一起'),
  t1d: L5('ノイズに埋もれた音も山として見える', 'A tone buried in noise still shows as a peak', 'Un tono enterrado en ruido aún se ve como pico', 'Um tom enterrado no ruído ainda aparece como pico', '埋在噪声里的音也能看到峰'),
  t2a: L5('窓 16 ms：いつ鳴ったかはくっきり、周波数はぼやける', '16 ms window: sharp in time, blurry in frequency', 'Ventana de 16 ms: nítido en tiempo, borroso en frecuencia', 'Janela de 16 ms: nítido no tempo, borrado na frequência', '16 ms 窗：时间清晰、频率模糊'),
  t2b: L5('窓 256 ms：周波数はくっきり、時間はぼやける', '256 ms window: sharp in frequency, blurry in time', 'Ventana de 256 ms: nítido en frecuencia, borroso en tiempo', 'Janela de 256 ms: nítido na frequência, borrado no tempo', '256 ms 窗：频率清晰、时间模糊'),
  t2c: L5('クリック音：短い窓だと縦の線になる', 'Clicks: a short window shows them as vertical lines', 'Clics: una ventana corta los muestra como líneas verticales', 'Cliques: uma janela curta mostra linhas verticais', '咔哒声：短窗下变成竖线'),
  t3a: L5('クリック音：高い周波数ほど鋭く見える', 'Clicks: sharper at higher frequencies', 'Clics: más nítidos en frecuencias altas', 'Cliques: mais nítidos nas frequências altas', '咔哒声：频率越高越锐利'),
  t3b: L5('山を 14 個に：周波数が鋭くなる', '14 cycles: sharper frequency', '14 ciclos: frecuencia más nítida', '14 ciclos: frequência mais nítida', '14 个周期：频率更锐利'),
  t3c: L5('だんだん高くなる音を STFT と比べる', 'Compare the rising tone with STFT', 'Compara el tono creciente con STFT', 'Compare o tom crescente com STFT', '把逐渐升高的音和 STFT 对比'),
  t4a: L5('a = 4：左半分に極 → 安定', 'a = 4: pole on the left → stable', 'a = 4: polo a la izquierda → estable', 'a = 4: polo à esquerda → estável', 'a = 4：极点在左半边 → 稳定'),
  t4b: L5('a = 0：極が σ=0 の線上 → ずっと続く', 'a = 0: pole on σ = 0 → keeps going', 'a = 0: polo en σ = 0 → continúa', 'a = 0: polo em σ = 0 → continua', 'a = 0：极点在 σ=0 线上 → 一直持续'),
  t4c: L5('a = −2：右半分に極 → 不安定（発散）', 'a = −2: pole on the right → unstable', 'a = −2: polo a la derecha → inestable', 'a = −2: polo à direita → instável', 'a = −2：极点在右半边 → 不稳定（发散）'),
  t4d: L5('f を上げると極が上へ移動する', 'Raise f and the pole moves up', 'Sube f y el polo sube', 'Aumente f e o polo sobe', '提高 f，极点向上移动'),
  g1: L5('スペクトル', 'Spectrum', 'Espectro', 'Espectro', '频谱'),
  g1d: L5('信号に含まれる周波数ごとの強さのグラフ。プリズムで光を虹に分けるのと同じ考え方', 'A graph of how strong each frequency is, like a prism splitting light into a rainbow', 'Gráfica de la fuerza de cada frecuencia, como un prisma que separa la luz', 'Gráfico da força de cada frequência, como um prisma separando a luz', '各频率强度的图，就像棱镜把光分成彩虹'),
  g2: L5('サンプリング周波数・ナイキスト周波数', 'Sample rate & Nyquist frequency', 'Frecuencia de muestreo y de Nyquist', 'Taxa de amostragem e frequência de Nyquist', '采样频率与奈奎斯特频率'),
  g2d: L5('1秒に何回測るか。その半分より高い音は正しく測れず、低い音に化ける（エイリアシング）', 'How many measurements per second. Anything above half of it cannot be measured and turns into a lower tone (aliasing)', 'Mediciones por segundo. Lo que pase de la mitad no se mide bien y se convierte en un tono más grave (aliasing)', 'Medições por segundo. O que passa da metade não é medido e vira um tom mais grave (aliasing)', '每秒测量多少次。高于其一半的频率无法正确测量，会变成低频（混叠）'),
  g3: L5('周波数分解能', 'Frequency resolution', 'Resolución en frecuencia', 'Resolução em frequência', '频率分辨率'),
  g3d: L5('どれだけ近い2つの周波数を見分けられるか。観測時間 T に反比例（≈ 1/T）', 'How close two frequencies can be and still be told apart: about 1/T for an observation time T', 'Qué tan cerca pueden estar dos frecuencias y aún distinguirse: unos 1/T', 'Quão próximas duas frequências podem estar e ainda ser distinguidas: cerca de 1/T', '能分辨多接近的两个频率，约等于观测时间的倒数 1/T'),
  g4: L5('スペクトル漏れ（リーケージ）', 'Spectral leakage', 'Fuga espectral', 'Vazamento espectral', '频谱泄漏'),
  g4d: L5('信号を途中で切ったために、1本のはずの山が周りの周波数へにじみ出ること', 'Because the signal is cut off, a single sharp peak spills into neighbouring frequencies', 'Al cortar la señal, un pico único se derrama a frecuencias vecinas', 'Ao cortar o sinal, um pico único se espalha para frequências vizinhas', '由于截断信号，本应是一根的峰渗到周围的频率'),
  g5: L5('窓関数（ハン・ハミング・ブラックマン）', 'Window functions (Hann, Hamming, Blackman)', 'Funciones ventana (Hann, Hamming, Blackman)', 'Funções janela (Hann, Hamming, Blackman)', '窗函数（汉宁、汉明、布莱克曼）'),
  g5d: L5('切り取った信号の両端をなめらかに 0 へ絞る重み。漏れが減るかわりに山が太る', 'Weights that fade both ends of the cut smoothly to 0: less leakage, wider peaks', 'Pesos que llevan los bordes suavemente a 0: menos fuga, picos más anchos', 'Pesos que levam as bordas suavemente a 0: menos vazamento, picos mais largos', '把截取信号两端平滑压到 0 的权重：泄漏减少，但峰变宽'),
  g6: L5('メインローブ・サイドローブ', 'Main lobe & side lobes', 'Lóbulo principal y laterales', 'Lóbulo principal e laterais', '主瓣与旁瓣'),
  g6d: L5('山の本体と、その左右に並ぶ小さなさざ波。サイドローブが低い窓ほど、強い音の横の弱い音を見つけやすい', 'The peak itself and the small ripples beside it. Lower side lobes make it easier to spot a weak tone next to a loud one', 'El pico y las pequeñas ondas a su lado. Lóbulos laterales bajos ayudan a ver un tono débil junto a uno fuerte', 'O pico e as pequenas ondas ao lado. Lóbulos laterais baixos ajudam a ver um tom fraco ao lado de um forte', '峰的主体及其两侧的小波纹。旁瓣越低，越容易在强音旁边找到弱音'),
  g7: L5('dB（デシベル）', 'dB (decibel)', 'dB (decibelio)', 'dB (decibel)', 'dB（分贝）'),
  g7d: L5('比を対数で表す単位。−20 dB で 1/10、−40 dB で 1/100。大小の差が大きいものを1枚に描ける', 'A logarithmic unit for ratios: −20 dB = 1/10, −40 dB = 1/100. It fits huge and tiny values in one picture', 'Unidad logarítmica: −20 dB = 1/10, −40 dB = 1/100. Permite ver valores enormes y diminutos juntos', 'Unidade logarítmica: −20 dB = 1/10, −40 dB = 1/100. Mostra valores enormes e minúsculos juntos', '以对数表示比值的单位：−20 dB 为 1/10，−40 dB 为 1/100，能把大小悬殊的值画在一张图里'),
  g8: L5('スペクトログラム', 'Spectrogram', 'Espectrograma', 'Espectrograma', '频谱图'),
  g8d: L5('横に時間、縦に周波数、明るさで強さを描いた図。声紋とも呼ばれる', 'Time across, frequency up, brightness = strength. Also called a voiceprint', 'Tiempo en horizontal, frecuencia en vertical, brillo = fuerza', 'Tempo na horizontal, frequência na vertical, brilho = força', '横轴时间、纵轴频率、亮度表示强度的图，也叫声纹'),
  g9: L5('窓長・ホップ・オーバーラップ', 'Window length, hop, overlap', 'Ventana, salto, solapamiento', 'Janela, salto, sobreposição', '窗长、跳步、重叠'),
  g9d: L5('1回に見る長さ、次の窓までずらす量、隣の窓と重なる割合。重ねると時間方向がなめらかになる', 'How long each look is, how far to move for the next, and how much neighbours share. More overlap = smoother in time', 'Lo que dura cada mirada, cuánto se mueve y cuánto se comparte. Más solapamiento = más suave', 'Quanto dura cada olhada, quanto se move e quanto se compartilha. Mais sobreposição = mais suave', '每次看多长、下一窗移动多少、与相邻窗重叠的比例。重叠越多时间方向越平滑'),
  g10: L5('不確定性原理（時間と周波数）', 'Uncertainty principle (time–frequency)', 'Principio de incertidumbre (tiempo–frecuencia)', 'Princípio da incerteza (tempo–frequência)', '不确定性原理（时间与频率）'),
  g10d: L5('時間の幅と周波数の幅の積には下限がある。短い音ほど音程があいまいになるのはこのため', 'The product of time width and frequency width has a lower limit; that is why very short sounds have no clear pitch', 'El producto de ancho temporal y de frecuencia tiene un límite inferior; por eso un sonido muy corto no tiene tono claro', 'O produto das larguras de tempo e frequência tem um limite; por isso sons muito curtos não têm altura clara', '时间宽度与频率宽度之积有下限，所以很短的声音听不出明确的音高'),
  g11: L5('マザーウェーブレット（モルレー）', 'Mother wavelet (Morlet)', 'Ondícula madre (Morlet)', 'Wavelet mãe (Morlet)', '母小波（Morlet）'),
  g11d: L5('基準になる小さな波。モルレーはサイン波に釣り鐘型の山（ガウス）をかけた形', 'The reference wave. A Morlet is a sine wave inside a bell-shaped (Gaussian) envelope', 'La onda de referencia. Morlet es un seno dentro de una campana gaussiana', 'A onda de referência. Morlet é um seno dentro de um sino gaussiano', '作为基准的小波。Morlet 是正弦波乘以钟形（高斯）包络'),
  g12: L5('スケール・スカログラム', 'Scale & scalogram', 'Escala y escalograma', 'Escala e escalograma', '尺度与尺度图'),
  g12d: L5('スケールは波の伸び縮みの倍率（大きいほど低い周波数）。スカログラムはその結果の時間×スケールの図', 'Scale is how much the wave is stretched (bigger = lower frequency). The scalogram is the resulting time × scale picture', 'La escala es cuánto se estira la onda (mayor = más grave). El escalograma es la imagen tiempo × escala', 'A escala é quanto a onda é esticada (maior = mais grave). O escalograma é a imagem tempo × escala', '尺度是小波的伸缩倍率（越大频率越低）。尺度图是由此得到的时间×尺度图'),
  g13: L5('定Q・影響円錐（COI）', 'Constant Q & cone of influence', 'Q constante y cono de influencia', 'Q constante e cone de influência', '恒 Q 与影响锥'),
  g13d: L5('周波数に比例した幅で見ること（音楽の音階と相性がよい）。COI は端の影響を受ける信用できない領域', 'Looking with a width proportional to frequency (fits musical scales). The COI is the edge-affected, unreliable area', 'Ancho proporcional a la frecuencia (encaja con escalas musicales). El COI es la zona afectada por los bordes', 'Largura proporcional à frequência (combina com escalas musicais). O COI é a área afetada pelas bordas', '以与频率成比例的宽度观察（与音阶相配）。COI 是受边界影响、不可信的区域'),
  g14: L5('s平面', 's-plane', 'Plano s', 'Plano s', 's 平面'),
  g14d: L5('横に減衰率 σ、縦に周波数 ω をとった複素数の平面。s = σ + iω', 'The complex plane with decay rate σ across and frequency ω up: s = σ + iω', 'Plano complejo con σ en horizontal y ω en vertical: s = σ + iω', 'Plano complexo com σ na horizontal e ω na vertical: s = σ + iω', '横轴衰减率 σ、纵轴频率 ω 的复平面，s = σ + iω'),
  g15: L5('極・零点', 'Poles & zeros', 'Polos y ceros', 'Polos e zeros', '极点与零点'),
  g15d: L5('変換の値が無限大になる点が極、0 になる点が零点。極の位置で揺れ方（速さ・おさまり方）が決まる', 'Poles are where the transform blows up, zeros where it is 0. Pole positions decide how a system rings and settles', 'Polos: donde se dispara; ceros: donde vale 0. Los polos deciden cómo oscila y se calma un sistema', 'Polos: onde explode; zeros: onde vale 0. Os polos decidem como um sistema oscila e se acalma', '变换值为无穷大的点是极点，为 0 的点是零点。极点位置决定振动的快慢与衰减'),
  g16: L5('収束領域（ROC）', 'Region of convergence (ROC)', 'Región de convergencia (ROC)', 'Região de convergência (ROC)', '收敛域（ROC）'),
  g16d: L5('積分がちゃんと有限の値になる σ の範囲。右向きに続く信号なら「いちばん右の極より右」', 'The σ values where the integral settles to a finite value; for signals that start at t = 0 it is everything right of the rightmost pole', 'Los σ donde la integral converge; para señales que empiezan en t = 0, todo a la derecha del polo más a la derecha', 'Os σ onde a integral converge; para sinais que começam em t = 0, tudo à direita do polo mais à direita', '积分收敛为有限值的 σ 范围；对从 t=0 开始的信号，就是最右侧极点的右边'),
  g17: L5('安定性・伝達関数', 'Stability & transfer function', 'Estabilidad y función de transferencia', 'Estabilidade e função de transferência', '稳定性与传递函数'),
  g17d: L5('伝達関数は「入力に対して出力がどうなるか」を s で表した式。極がすべて左半分なら安定。音のフィルタもこれで設計する', 'A transfer function describes output vs input in terms of s. All poles on the left = stable. Audio filters are designed this way', 'La función de transferencia describe salida frente a entrada en s. Todos los polos a la izquierda = estable. Así se diseñan los filtros', 'A função de transferência descreve saída vs entrada em s. Todos os polos à esquerda = estável. Assim se projetam filtros', '传递函数用 s 表示"输入对应怎样的输出"。所有极点都在左半边即稳定，音频滤波器也是这样设计的'),
};

const WINS = {
  rect: { f: () => 1, ml: 2, sl: -13 },
  hann: { f: (t) => .5 - .5 * Math.cos(2 * Math.PI * t), ml: 4, sl: -31 },
  hamm: { f: (t) => .54 - .46 * Math.cos(2 * Math.PI * t), ml: 4, sl: -43 },
  black: { f: (t) => .42 - .5 * Math.cos(2 * Math.PI * t) + .08 * Math.cos(4 * Math.PI * t), ml: 6, sl: -58 },
};
const TS = [128, 256, 512, 1024];
const HOPS = [1, .5, .25, .125];

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T } = api;
  const P = { step: 0, sig: 'near', win: 'rect', T: 3, db: true, wl: 128, hop: 2, cyc: 6, a: 4, f: 30, noise: false };
  let x = new Float64Array(N), drawing = false, lastI = -1, pend = 0, snap = null, look = null, hv = null;
  const noise = (() => { let s = 12345; const r = new Float64Array(4 * N); for (let i = 0; i < r.length; i++) { let a = 0; for (let k = 0; k < 4; k++) { s = (s * 1103515245 + 12345) >>> 0; a += s / 4294967296; } r[i] = (a - 2) * 1.2; } return r; })();
  view.innerHTML = `
    ${stepBar('nSteps', ['an1', 'an2', 'an3', 'an4'])}
    <div class="lrow">
      <label class="vh" for="nSig1" data-i="anSig"></label>
      <select id="nSig1"><option value="near" data-i="sNear"></option><option value="chirp" data-i="sChirp"></option><option value="tones" data-i="sTones"></option><option value="damp" data-i="sDamp"></option><option value="click" data-i="sClick"></option><option value="draw" data-i="sDraw"></option></select>
      <label class="chk"><input type="checkbox" id="nNoise"><span data-i="anNoise"></span></label>
    </div>
    <figure><figcaption><b data-i="anSigT"></b><span id="nDrawH" data-i="anDrawH" hidden></span></figcaption><canvas id="nSig" width="900" height="170" style="touch-action:none"></canvas></figure>
    <figure><figcaption><b data-i="anResT"></b><span data-i="anHover"></span></figcaption><canvas id="nRes" width="900" height="360" style="touch-action:none;cursor:crosshair"></canvas>
      <output id="nRd" class="zz" style="max-height:none;min-height:30px"></output></figure>`;
  const winSel = (id) => `<div class="fld"><div class="fh"><label for="${id}" data-i="pWinF"></label></div><select id="${id}"><option value="rect" data-i="wRect"></option><option value="hann" data-i="wHann"></option><option value="hamm" data-i="wHamm"></option><option value="black" data-i="wBlack"></option></select></div>`;
  side.innerHTML = `
    <div class="lsec" id="nS0">
      <p class="expl" data-i-html="nx1"></p>
      ${winSel('nWf')}
      ${slider('nT', 'pT', 0, 3, 1, P.T, v => TS[v] / FS + ' s')}
      <label class="chk"><input type="checkbox" id="nDb" checked><span data-i="pDb"></span></label>
      <div class="kv" id="nK0"></div>
      ${tryBox([['t1a', 'leak'], ['t1b', 'hann'], ['t1c', 'short'], ['t1d', 'noisy']])}
      ${glossary([['g1', 'g1d'], ['g2', 'g2d'], ['g3', 'g3d'], ['g4', 'g4d'], ['g5', 'g5d'], ['g6', 'g6d'], ['g7', 'g7d']])}
    </div>
    <div class="lsec" id="nS1" hidden>
      <p class="expl" data-i-html="nx2"></p>
      ${slider('nw', 'pWin', 3, 9, 1, 7, v => (2 ** v) + ' ms')}
      ${slider('nh', 'pHop', 0, 3, 1, P.hop, v => Math.round((1 - HOPS[v]) * 1000) / 10 + '%')}
      ${winSel('nWf2')}
      <div class="kv" id="nK1"></div>
      ${tryBox([['t2a', 'w16'], ['t2b', 'w256'], ['t2c', 'clk']])}
      ${glossary([['g8', 'g8d'], ['g9', 'g9d'], ['g10', 'g10d'], ['g5', 'g5d']])}
    </div>
    <div class="lsec" id="nS2" hidden>
      <p class="expl" data-i-html="nx3"></p>
      ${slider('nc', 'pCyc', 3, 16, 1, P.cyc)}
      <div class="kv" id="nK2"></div>
      ${tryBox([['t3a', 'wclk'], ['t3b', 'c14'], ['t3c', 'cmp']])}
      ${glossary([['g11', 'g11d'], ['g12', 'g12d'], ['g13', 'g13d'], ['g10', 'g10d']])}
    </div>
    <div class="lsec" id="nS3" hidden>
      <p class="expl" data-i-html="nx4"></p>
      ${slider('na', 'pA', -30, 100, 1, P.a * 10, v => (v / 10).toFixed(1) + ' /s')}
      ${slider('nf', 'pF', 5, 120, 1, P.f, v => v + ' Hz')}
      <div class="kv" id="nK3"></div>
      ${tryBox([['t4a', 'st'], ['t4b', 'mg'], ['t4c', 'un'], ['t4d', 'up']])}
      ${glossary([['g14', 'g14d'], ['g15', 'g15d'], ['g16', 'g16d'], ['g17', 'g17d']])}
    </div>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);
  const kv = (id, rows) => { $(id).innerHTML = rows.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join(''); };
  const hz = (f) => (f < 10 ? f.toFixed(2) : f < 100 ? f.toFixed(1) : f.toFixed(0)) + ' Hz';
  const ms = (t) => (t * 1000 < 10 ? (t * 1000).toFixed(1) : Math.round(t * 1000)) + ' ms';

  // ---------- signals
  const val1 = (k, t) => k === 'chirp' ? Math.sin(2 * Math.PI * (6 * t + 70 * t * t))
    : k === 'tones' ? (t < .5 ? Math.sin(2 * Math.PI * 24 * t) : Math.sin(2 * Math.PI * 96 * t))
      : k === 'near' ? .7 * Math.sin(2 * Math.PI * 40 * t) + .45 * Math.sin(2 * Math.PI * 47.5 * t + 1)
        : k === 'damp' ? Math.exp(-P.a * t) * Math.sin(2 * Math.PI * P.f * t)
          : .6 * Math.sin(2 * Math.PI * 12 * t) + ([.2, .45, .7].some(c => Math.abs((t % 1) - c) < .004) ? 1.4 : 0);
  let drawn = null;
  function makeSignal() {
    if (P.sig === 'draw') { if (!drawn) { drawn = new Float64Array(N); for (let i = 0; i < N; i++) drawn[i] = .6 * Math.sin(2 * Math.PI * 5 * i / FS); } x.set(drawn); }
    else for (let i = 0; i < N; i++) x[i] = val1(P.sig, i / FS);
    if (P.noise) for (let i = 0; i < N; i++) x[i] += noise[i] * .5;
  }
  const winArr = (name, L) => { const f = WINS[name].f; return Float64Array.from({ length: L }, (_, i) => f(L > 1 ? i / (L - 1) : .5)); };

  function drawSig() {
    const c = $('nSig'), g = c.getContext('2d'), W = c.width, H = c.height;
    let amp = 1.6; for (let i = 0; i < N; i++) amp = Math.max(amp, Math.abs(x[i]) * 1.05);
    const Y = (v) => H / 2 - v / amp * (H / 2 - 6);
    g.fillStyle = '#0f1c17'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(200,222,210,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    // what the current step looks at: the analysed stretch and window (1, 2) or the wavelet (3)
    let ov = null;
    if (P.step === 0) { const L = TS[P.T]; ov = { i0: 0, L, w: winArr(P.win, L) }; }
    else if (P.step === 1) { const L = P.wl, t = hv ? hv.t : .5, i0 = Math.max(0, Math.min(N - L, Math.round(t * FS - L / 2))); ov = { i0, L, w: winArr(P.win, L) }; }
    else if (P.step === 2 && hv) {
      const s = P.cyc / (2 * Math.PI * hv.f), L = Math.min(N, Math.round(8 * s * FS)), i0 = Math.round(hv.t * FS - L / 2);
      ov = { i0, L, w: Float64Array.from({ length: L }, (_, i) => { const tt = (i - L / 2) / FS; return Math.exp(-.5 * (tt / s) ** 2); }), wave: hv.f };
    }
    if (ov) {
      g.fillStyle = 'rgba(127,220,196,.08)'; g.fillRect(ov.i0 / N * W, 0, ov.L / N * W, H);
      if (P.step === 0 && ov.L < N) { g.fillStyle = 'rgba(15,28,23,.7)'; g.fillRect(ov.L / N * W, 0, W, H); }
    }
    g.strokeStyle = '#ffe28a'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < N; i++) { const px = i / (N - 1) * W, py = Y(x[i]); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
    if (ov) {
      g.strokeStyle = '#7fdcc4'; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < ov.L; i++) {
        const n = ov.i0 + i; if (n < 0 || n >= N) continue;
        const v = ov.wave ? ov.w[i] * Math.cos(2 * Math.PI * ov.wave * (i - ov.L / 2) / FS) * amp * .8 : ov.w[i] * amp * .9;
        const px = n / (N - 1) * W, py = Y(v); if (i && n > 0) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.stroke();
      if (!ov.wave) { g.setLineDash([3, 4]); g.beginPath(); for (let i = 0; i < ov.L; i++) { const n = ov.i0 + i, px = n / (N - 1) * W, py = Y(-ov.w[i] * amp * .9); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); g.setLineDash([]); }
    }
  }

  let sc = 1;
  const F = (px, w = 400) => `${w} ${Math.round(px * sc)}px ${getComputedStyle(document.body).fontFamily}`;
  function heat(g, W, H, cols, rows, val, lo, hi) {
    const im = g.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = Math.max(0, Math.min(255, Math.round((val(c, r) - lo) / (hi - lo) * 255))), o = (r * cols + c) * 4;
      im.data[o] = CMAP[v * 3]; im.data[o + 1] = CMAP[v * 3 + 1]; im.data[o + 2] = CMAP[v * 3 + 2]; im.data[o + 3] = 255;
    }
    const tc = document.createElement('canvas'); tc.width = cols; tc.height = rows; tc.getContext('2d').putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(tc, 0, 0, W, H);
  }
  function labels(g, W, H, bottom, left) {
    g.font = F(13); g.fillStyle = 'rgba(251,248,238,.85)';
    g.textAlign = 'right'; g.fillText(bottom, W - 8 * sc, H - 8 * sc); g.textAlign = 'left'; g.fillText(left, 8 * sc, 18 * sc);
  }
  function fTicks(g, W, H) {
    g.fillStyle = 'rgba(251,248,238,.55)'; g.font = F(11);
    for (let f = 40; f < FMAX; f += 40) { const y = H - f / FMAX * H; g.fillText(f + ' Hz', 4 * sc, y - 3); g.fillRect(0, y, 6 * sc, 1); }
  }

  // ---------- 1: Fourier spectrum of the first T seconds
  function stepFourier(g, W, H) {
    const L = TS[P.T], M = 8192, w = winArr(P.win, L), re = new Float64Array(M), im = new Float64Array(M);
    let ws = 0; for (let i = 0; i < L; i++) { re[i] = x[i] * w[i]; ws += w[i]; }
    fft(re, im);
    const kmax = Math.round(FMAX / FS * M), m = new Float64Array(kmax + 1);
    let mx = 1e-12, pk = 0;
    for (let k = 0; k <= kmax; k++) { m[k] = Math.hypot(re[k], im[k]) * 2 / ws; if (m[k] > mx) { mx = m[k]; pk = k; } }
    const DB = 80, top = 26 * sc, bot = H - 22 * sc;
    const yv = (v) => P.db ? top + (Math.min(0, Math.max(-DB, 20 * Math.log10(v / mx + 1e-12))) / -DB) * (bot - top) : bot - v / mx * (bot - top);
    // grid
    g.strokeStyle = 'rgba(200,222,210,.12)'; g.lineWidth = 1; g.fillStyle = 'rgba(251,248,238,.5)'; g.font = F(11);
    if (P.db) for (let d = 0; d <= DB; d += 20) { const y = top + d / DB * (bot - top); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(-d + ' dB', 4 * sc, y - 3); }
    for (let f = 0; f <= FMAX; f += 20) { const px = f / FMAX * W; g.beginPath(); g.moveTo(px, top); g.lineTo(px, bot); g.stroke(); g.fillText(f + ' Hz', px + 3, H - 6 * sc); }
    // the side-lobe level of this window
    if (P.db) { const y = top + (-WINS[P.win].sl / DB) * (bot - top); g.strokeStyle = 'rgba(208,180,245,.6)'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); }
    g.beginPath(); g.moveTo(0, bot);
    for (let k = 0; k <= kmax; k++) g.lineTo(k / kmax * W, yv(m[k]));
    g.lineTo(W, bot); g.closePath(); g.fillStyle = 'rgba(154,216,242,.22)'; g.fill();
    g.beginPath(); for (let k = 0; k <= kmax; k++) { const px = k / kmax * W, py = yv(m[k]); if (k) g.lineTo(px, py); else g.moveTo(px, py); }
    g.strokeStyle = '#9ad8f2'; g.lineWidth = 2; g.stroke();
    // resolution bar under the strongest peak
    const fpk = pk * FS / M, dfx = (FS / L) / FMAX * W, px = fpk / FMAX * W;
    g.strokeStyle = '#7fdcc4'; g.lineWidth = 3; g.beginPath(); g.moveTo(px - dfx / 2, top - 8 * sc); g.lineTo(px + dfx / 2, top - 8 * sc); g.stroke();
    g.fillStyle = '#7fdcc4'; g.font = F(12, 600); g.textAlign = 'center'; g.fillText('Δf = ' + hz(FS / L), px, top - 13 * sc); g.textAlign = 'left';
    g.font = F(13); g.fillStyle = 'rgba(251,248,238,.85)'; g.textAlign = 'right'; g.fillText(T('axFreq'), W - 8 * sc, bot - 8 * sc); g.textAlign = 'left';
    kv('nK0', [[T('kFs'), FS + ' Hz'], [T('kNy'), FS / 2 + ' Hz'], [T('kDf') + ' (1/T)', hz(FS / L)], [T('kML'), hz(WINS[P.win].ml * FS / L)], [T('kSL'), WINS[P.win].sl + ' dB'], [T('kPeak'), hz(fpk)]]);
    look = (u, v) => { const k = Math.round(u * kmax), f = k * FS / M; return `f = ${hz(f)} · ${(20 * Math.log10(m[k] / mx + 1e-12)).toFixed(1)} dB · ${T('kDf')} ${hz(FS / L)}`; };
  }

  // ---------- 2: spectrogram
  function stepStft(g, W, H) {
    const L = P.wl, hop = Math.max(1, Math.round(L * HOPS[P.hop])), cols = Math.floor((N - L) / hop) + 1, w = winArr(P.win, L);
    const M = Math.max(L, 256), kmax = Math.round(FMAX / FS * M), spec = [];
    let mx = 1e-9;
    for (let cI = 0; cI < cols; cI++) {
      const re = new Float64Array(M), im = new Float64Array(M);
      for (let i = 0; i < L; i++) re[i] = x[cI * hop + i] * w[i];
      fft(re, im);
      const m = new Float64Array(kmax + 1); for (let k = 0; k <= kmax; k++) { m[k] = Math.hypot(re[k], im[k]); mx = Math.max(mx, m[k]); }
      spec.push(m);
    }
    heat(g, W, H, cols, kmax + 1, (cc, r) => 20 * Math.log10(spec[cc][kmax - r] / mx + 1e-6), -50, 0);
    fTicks(g, W, H);
    labels(g, W, H, T('axTime'), T('axFreqU'));
    const dt = L / FS, df = FS / L;
    kv('nK1', [[T('kDt') + ' (' + T('pWin') + ')', ms(dt)], [T('kDf'), hz(df)], [T('kTF'), (dt * df).toFixed(2)], [T('kHop'), ms(hop / FS)], [T('kFrames'), String(cols)]]);
    look = (u, v) => {
      const t = u, f = (1 - v) * FMAX, cI = Math.max(0, Math.min(cols - 1, Math.round((t * N - L / 2) / hop))), k = Math.round(f / FMAX * kmax);
      return `t = ${ms(t)} · f = ${hz(f)} · ${(20 * Math.log10(spec[cI][k] / mx + 1e-6)).toFixed(1)} dB`;
    };
  }

  // ---------- 3: Morlet scalogram
  function stepWavelet(g, W, H) {
    const re = Float64Array.from(x), im = new Float64Array(N); fft(re, im);
    const rows = 120, fmin = 2, w0 = P.cyc, out = [], fr = [];
    let mx = 1e-9;
    for (let r = 0; r < rows; r++) {
      const f = FMAX * Math.pow(fmin / FMAX, r / (rows - 1)), s = w0 / (2 * Math.PI * f), cr = new Float64Array(N), ci = new Float64Array(N);
      fr.push(f);
      for (let k = 1; k < N / 2; k++) { const om = 2 * Math.PI * k * FS / N, psi = Math.exp(-.5 * (s * om - w0) ** 2) * Math.sqrt(s); cr[k] = re[k] * psi * 2; ci[k] = im[k] * psi * 2; }
      fft(cr, ci, true);
      const row = new Float64Array(N); for (let i = 0; i < N; i++) { row[i] = Math.hypot(cr[i], ci[i]) / N; mx = Math.max(mx, row[i]); }
      out.push(row);
    }
    heat(g, W, H, N, rows, (cc, r) => Math.sqrt(out[r][cc] / mx), 0, 1);
    // cone of influence: within √2·s of either end the wavelet hangs over the edge
    g.fillStyle = 'rgba(15,28,23,.45)'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5;
    for (const side0 of [0, 1]) {
      g.beginPath(); g.moveTo(side0 ? W : 0, 0);
      for (let r = 0; r < rows; r++) { const s = w0 / (2 * Math.PI * fr[r]), tt = Math.min(.5, Math.SQRT2 * s), px = (side0 ? 1 - tt : tt) * W, py = r / (rows - 1) * H; g.lineTo(px, py); }
      g.lineTo(side0 ? W : 0, H); g.closePath(); g.fill();
      g.beginPath();
      for (let r = 0; r < rows; r++) { const s = w0 / (2 * Math.PI * fr[r]), tt = Math.min(.5, Math.SQRT2 * s), px = (side0 ? 1 - tt : tt) * W, py = r / (rows - 1) * H; if (r) g.lineTo(px, py); else g.moveTo(px, py); }
      g.stroke();
    }
    g.fillStyle = 'rgba(251,248,238,.55)'; g.font = F(11);
    for (const f of [5, 10, 20, 40, 80, 160]) { const y = Math.log(FMAX / f) / Math.log(FMAX / fmin) * H; g.fillText(f + ' Hz', 4 * sc, Math.max(12 * sc, y - 3)); g.fillRect(0, y, 6 * sc, 1); }
    labels(g, W, H, T('axTime'), '');
    const wid = (f) => { const s = w0 / (2 * Math.PI * f); return `${ms(2 * s)} / ${hz(1 / (Math.PI * s))}`; };
    kv('nK2', [['20 Hz' + T('kAt'), wid(20)], ['100 Hz' + T('kAt'), wid(100)], ['Q', (w0 / 2).toFixed(1)]]);
    look = (u, v) => { const r = Math.max(0, Math.min(rows - 1, Math.round(v * (rows - 1)))), i = Math.max(0, Math.min(N - 1, Math.round(u * N))); hv = { t: u, f: fr[r] }; return `t = ${ms(u)} · f = ${hz(fr[r])} · ${(out[r][i] / mx * 100).toFixed(0)}%`; };
  }

  // ---------- 4: Laplace s-plane
  function stepLaplace(g, W, H) {
    // use 4 s of the signal (a drawn or rising one repeats), so slowly fading signals are measured properly
    const FL = 512, NL = 4 * FL, dt = 1 / FL, xl = new Float64Array(NL);
    for (let n = 0; n < NL; n++) {
      const t = n * dt;
      xl[n] = P.sig === 'draw' ? drawn[Math.floor((t % 1) * FS)] : P.sig === 'chirp' ? Math.sin(2 * Math.PI * (6 * (t % 1) + 70 * (t % 1) ** 2)) : val1(P.sig, t);
      if (P.noise) xl[n] += noise[n] * .5;
    }
    const cols = 160, rows = 140, smin = -8, smax = 8, fmx = FMAX, wmax = 2 * Math.PI * fmx, val = [], conv = [];
    let hi = -1e9;
    for (let cI = 0; cI < cols; cI++) {
      const sg = smin + (smax - smin) * cI / (cols - 1), wv = new Float64Array(NL);
      let e1 = 0, e2 = 0;
      for (let n = 0; n < NL; n++) { wv[n] = xl[n] * Math.exp(-sg * n * dt) * dt; if (n < NL / 2) e1 += Math.abs(wv[n]); else e2 += Math.abs(wv[n]); }
      // the integral settles only if the later half adds less than the earlier half (σ > decay rate)
      const ok = e2 < e1 * .97; conv.push(ok);
      const col = new Float64Array(rows);
      for (let r = 0; r < rows; r++) {
        const om = wmax * (1 - r / (rows - 1)), cr = Math.cos(om * dt), si = -Math.sin(om * dt);
        let pr = 1, pi = 0, ar = 0, ai = 0;
        for (let n = 0; n < NL; n++) { ar += wv[n] * pr; ai += wv[n] * pi; const t = pr * cr - pi * si; pi = pr * si + pi * cr; pr = t; }
        col[r] = Math.log10(Math.hypot(ar, ai) + 1e-12); if (ok) hi = Math.max(hi, col[r]);
      }
      val.push(col);
    }
    if (hi < -1e8) hi = Math.max(...val.map(c => Math.max(...c)));
    heat(g, W, H, cols, rows, (cc, r) => val[cc][r], hi - 2.5, hi);
    const cw = W / cols; let first = -1;
    for (let cI = 0; cI < cols; cI++) if (!conv[cI]) first = cI;
    if (first >= 0) {
      const xr = (first + 1) * cw;
      g.fillStyle = 'rgba(15,28,23,.93)'; g.fillRect(0, 0, xr, H);
      g.save(); g.beginPath(); g.rect(0, 0, xr, H); g.clip(); g.strokeStyle = 'rgba(200,222,210,.18)'; g.lineWidth = 1;
      for (let k = -H; k < xr; k += 12) { g.beginPath(); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(208,180,245,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xr, 0); g.lineTo(xr, H); g.stroke();
      if (xr > 120) { g.fillStyle = '#d0b4f5'; g.font = F(13, 600); g.textAlign = 'center'; g.fillText(T('axDiv'), xr / 2, H / 2); g.textAlign = 'left'; }
    }
    g.fillStyle = 'rgba(251,248,238,.6)'; g.font = F(12); g.textAlign = 'center';
    for (let sv = -6; sv <= 6; sv += 2) if (sv) g.fillText(String(sv), (sv - smin) / (smax - smin) * W, H - 26 * sc);
    g.textAlign = 'left';
    fTicks(g, W, H);
    const x0 = (0 - smin) / (smax - smin) * W;
    g.strokeStyle = '#7fdcc4'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, H); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#7fdcc4'; g.font = F(13, 600); g.fillText(T('axHere'), x0 + 8, 24 * sc);
    labels(g, W, H, T('axSigma'), T('axOmega'));
    const rows4 = [];
    if (P.sig === 'damp') {
      const px = (-P.a - smin) / (smax - smin) * W, py = H - P.f / fmx * H, r = 9 * sc;
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(px - r, py - r); g.lineTo(px + r, py + r); g.moveTo(px + r, py - r); g.lineTo(px - r, py + r); g.stroke();
      g.fillStyle = '#fff'; g.font = F(12, 600); g.fillText(T('axPole'), px + r + 4, py - r);
      rows4.push([T('kPole'), `${(-P.a).toFixed(1)} ± i·2π·${P.f}`], [T('kStab'), T(P.a > .05 ? 'stStable' : P.a < -.05 ? 'stUnst' : 'stMarg')], [T('kRoc'), `σ > ${(-P.a).toFixed(1)}`]);
    }
    kv('nK3', rows4);
    look = (u, v) => { const cI = Math.max(0, Math.min(cols - 1, Math.round(u * (cols - 1)))), r = Math.max(0, Math.min(rows - 1, Math.round(v * (rows - 1)))); const sg = smin + (smax - smin) * cI / (cols - 1); return `σ = ${sg.toFixed(1)} · f = ${hz((1 - v) * fmx)} · ${conv[cI] ? 'log|X| = ' + val[cI][r].toFixed(2) : T('axDiv')}`; };
  }

  function analyse() {
    const c = $('nRes'), g = c.getContext('2d'), W = c.width, H = c.height;
    sc = Math.min(2.6, Math.max(1, W / (c.clientWidth || W)));
    g.fillStyle = '#0f1c17'; g.fillRect(0, 0, W, H);
    [stepFourier, stepStft, stepWavelet, stepLaplace][P.step](g, W, H);
    snap = g.getImageData(0, 0, W, H);
    $('nRd').textContent = '';
  }
  function run() { makeSignal(); drawSig(); cancelAnimationFrame(pend); pend = requestAnimationFrame(analyse); }

  // ---------- hover readout
  const res = $('nRes');
  const onHover = (e) => {
    if (!snap || !look) return;
    const r = res.getBoundingClientRect(), u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), v = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    if (P.step === 1) hv = { t: u, f: (1 - v) * FMAX };
    $('nRd').textContent = look(u, v);
    const g = res.getContext('2d'), W = res.width, H = res.height;
    g.putImageData(snap, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(u * W, 0); g.lineTo(u * W, H); if (P.step) { g.moveTo(0, v * H); g.lineTo(W, v * H); } g.stroke(); g.setLineDash([]);
    if (P.step === 1 || P.step === 2) drawSig();
  };
  res.addEventListener('pointermove', onHover);
  res.addEventListener('pointerdown', onHover);
  res.addEventListener('pointerleave', () => { if (snap) res.getContext('2d').putImageData(snap, 0, 0); hv = null; if (P.step === 1 || P.step === 2) drawSig(); });

  // ---------- draw your own signal
  const sigC = $('nSig');
  const paint = (e) => {
    const r = sigC.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - r.left) / r.width * (N - 1))));
    const v = Math.max(-1.5, Math.min(1.5, -((e.clientY - r.top) / r.height - .5) * 2 * 1.6));
    const a = lastI < 0 ? i : lastI, va = lastI < 0 ? v : drawn[lastI];
    for (let k = Math.min(a, i); k <= Math.max(a, i); k++) drawn[k] = a === i ? v : va + (v - va) * (k - a) / (i - a);
    lastI = i; makeSignal(); drawSig();
  };
  const setSig = (v) => { P.sig = v; $('nSig1').value = v; $('nDrawH').hidden = v !== 'draw'; run(); };
  sigC.addEventListener('pointerdown', (e) => { if (P.sig !== 'draw') { if (!drawn) drawn = new Float64Array(N); drawn.set(x); setSig('draw'); } drawing = true; lastI = -1; sigC.setPointerCapture(e.pointerId); paint(e); });
  sigC.addEventListener('pointermove', (e) => { if (drawing) paint(e); });
  sigC.addEventListener('pointerup', () => { if (drawing) { drawing = false; run(); } });

  // ---------- wiring
  const setR = (id, v) => { const r = $(id); r.value = v; r.dispatchEvent(new Event('input')); };
  const setW = (v) => { P.win = v; $('nWf').value = v; $('nWf2').value = v; run(); };
  bindSteps(view, 'nSteps', (i) => {
    P.step = i; hv = null;
    for (let k = 0; k < 4; k++) $('nS' + k).hidden = k !== i;
    if (i === 3 && P.sig !== 'damp') setSig('damp'); else run();
  });
  $('nSig1').onchange = (e) => setSig(e.target.value);
  $('nNoise').onchange = (e) => { P.noise = e.target.checked; run(); };
  $('nWf').onchange = (e) => setW(e.target.value);
  $('nWf2').onchange = (e) => setW(e.target.value);
  $('nDb').onchange = (e) => { P.db = e.target.checked; run(); };
  bindSlider(side, 'nT', v => TS[v] / FS + ' s', v => { P.T = v; run(); }, api.fill);
  bindSlider(side, 'nw', v => (2 ** v) + ' ms', v => { P.wl = 2 ** v; run(); }, api.fill);
  bindSlider(side, 'nh', v => Math.round((1 - HOPS[v]) * 1000) / 10 + '%', v => { P.hop = v; run(); }, api.fill);
  bindSlider(side, 'nc', null, v => { P.cyc = v; run(); }, api.fill);
  bindSlider(side, 'na', v => (v / 10).toFixed(1) + ' /s', v => { P.a = v / 10; if (P.sig !== 'damp') setSig('damp'); else run(); }, api.fill);
  bindSlider(side, 'nf', v => v + ' Hz', v => { P.f = v; if (P.sig !== 'damp') setSig('damp'); else run(); }, api.fill);
  const TRY = {
    leak: () => { setSig('near'); setW('rect'); setR('nT', 3); $('nDb').checked = P.db = true; run(); },
    hann: () => { setSig('near'); setW('hann'); setR('nT', 3); $('nDb').checked = P.db = true; run(); },
    short: () => { setSig('near'); setW('hann'); setR('nT', 0); },
    noisy: () => { $('nNoise').checked = P.noise = true; setSig('near'); setW('hann'); setR('nT', 3); },
    w16: () => { setSig('chirp'); setR('nw', 4); },
    w256: () => { setSig('chirp'); setR('nw', 8); },
    clk: () => { setSig('click'); setR('nw', 3); },
    wclk: () => { setSig('click'); setR('nc', 5); },
    c14: () => { setSig('tones'); setR('nc', 14); },
    cmp: () => { setSig('chirp'); setR('nc', 6); },
    st: () => { setR('nf', 30); setR('na', 40); },
    mg: () => { setR('nf', 30); setR('na', 0); },
    un: () => { setR('nf', 30); setR('na', -20); },
    up: () => { setR('na', 30); setR('nf', 90); },
  };
  side.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => TRY[b.dataset.try](); });
  run();
  return { destroy() { cancelAnimationFrame(pend); }, refresh() { run(); } };
}
