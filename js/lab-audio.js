// Sound lab in three steps:
//  1. Filters (live Web Audio biquads: low-pass, high-pass, band-pass, notch, peaking, with an LFO)
//  2. Digitising (sampling rate -> Nyquist / aliasing, bit depth -> quantisation noise, dither)
//  3. Compression (short-time Fourier transform: keep strongest parts / MP3-style rules)
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons, stepBar, bindSteps, glossary, tryBox } from './lab.js';

const L5 = (ja, en, es, pt, zh) => [ja, en, es, pt, zh];
const STR = {
  la1: L5('フィルタ', 'Filters', 'Filtros', 'Filtros', '滤波器'),
  la2: L5('デジタル化', 'Digitising', 'Digitalizar', 'Digitalizar', '数字化'),
  la3: L5('圧縮（MP3）', 'Compression (MP3)', 'Compresión (MP3)', 'Compressão (MP3)', '压缩（MP3）'),
  laSrc: L5('音源', 'Source', 'Fuente', 'Fonte', '音源'),
  srcTune: L5('サンプル曲', 'Sample tune', 'Melodía', 'Música', '示例乐曲'),
  srcNoise: L5('ホワイトノイズ', 'White noise', 'Ruido blanco', 'Ruído branco', '白噪声'),
  srcSweep: L5('スイープ（低→高）', 'Sweep (low → high)', 'Barrido (grave → agudo)', 'Varredura (grave → agudo)', '扫频（低→高）'),
  srcVoice: L5('声っぽい音', 'Voice-like', 'Tipo voz', 'Tipo voz', '类人声'),
  laPick: L5('ファイル…', 'File…', 'Archivo…', 'Arquivo…', '文件…'),
  laPlay: L5('再生', 'Play', 'Reproducir', 'Tocar', '播放'),
  laStop: L5('停止', 'Stop', 'Detener', 'Parar', '停止'),
  laBypass: L5('加工前を聞く（A/B）', 'Hear the original (A/B)', 'Oír el original (A/B)', 'Ouvir o original (A/B)', '听处理前（A/B）'),
  laVol: L5('最初は音量を小さめに', 'Start with the volume low', 'Empieza con poco volumen', 'Comece com volume baixo', '请先把音量调小'),
  laSpec: L5('スペクトル（今鳴っている音の周波数ごとの強さ）', 'Spectrum (strength of each frequency right now)', 'Espectro (fuerza de cada frecuencia ahora)', 'Espectro (força de cada frequência agora)', '频谱（此刻各频率的强度）'),
  laSpecH: L5('横：周波数（対数）　縦：強さ dB　青い線：フィルタの特性', 'Across: frequency (log) · Up: level dB · Blue: filter response', 'Horizontal: frecuencia (log) · Vertical: nivel dB · Azul: respuesta del filtro', 'Horizontal: frequência (log) · Vertical: nível dB · Azul: resposta do filtro', '横：频率（对数）　纵：强度 dB　蓝线：滤波器特性'),
  laDrag: L5('グラフをドラッグ：左右で周波数、上下で Q / ゲイン', 'Drag the graph: left/right = frequency, up/down = Q / gain', 'Arrastra: izquierda/derecha = frecuencia, arriba/abajo = Q / ganancia', 'Arraste: esquerda/direita = frequência, cima/baixo = Q / ganho', '拖动图表：左右调频率，上下调 Q / 增益'),
  laWave: L5('波形（拡大）', 'Waveform (zoomed in)', 'Forma de onda (ampliada)', 'Forma de onda (ampliada)', '波形（放大）'),
  laWaveH: L5('灰：元の波　金：加工後　点：標本化した瞬間', 'Grey: original · Gold: processed · Dots: sampling instants', 'Gris: original · Oro: procesado · Puntos: instantes de muestreo', 'Cinza: original · Ouro: processado · Pontos: instantes de amostragem', '灰：原始波形　金：处理后　点：采样时刻'),
  laSpecO: L5('元の音のスペクトログラム', 'Original spectrogram', 'Espectrograma original', 'Espectrograma original', '原声的频谱图'),
  laSpecP: L5('圧縮後のスペクトログラム', 'Compressed spectrogram', 'Espectrograma comprimido', 'Espectrograma comprimido', '压缩后的频谱图'),
  laAxis: L5('横：時間　縦：周波数　明るさ：強さ', 'Across: time · Up: frequency · Brightness: level', 'Horizontal: tiempo · Vertical: frecuencia · Brillo: nivel', 'Horizontal: tempo · Vertical: frequência · Brilho: nível', '横：时间　纵：频率　亮度：强度'),
  // step 1
  ex1: L5('<b class="tm">フィルタ</b>は、特定の<b class="tm">周波数</b>（音の高さ）だけを通したり削ったりする仕組みです。境目の周波数を<b class="tm">カットオフ周波数 fc</b>、とがり具合を<b class="tm">Q値</b>と呼びます。イコライザ、電話の声、ワウペダル、スマホのノイズ除去もみんなフィルタです。',
    'A <b class="tm">filter</b> lets some <b class="tm">frequencies</b> (pitches) through and removes others. The edge is the <b class="tm">cut-off frequency fc</b>; the sharpness is the <b class="tm">Q factor</b>. Equalisers, telephone voices, wah pedals and noise reduction are all filters.',
    'Un <b class="tm">filtro</b> deja pasar unas <b class="tm">frecuencias</b> (tonos) y quita otras. El borde es la <b class="tm">frecuencia de corte fc</b>; lo afilado, el <b class="tm">factor Q</b>. Ecualizadores, voz telefónica, pedal wah y reducción de ruido son filtros.',
    'Um <b class="tm">filtro</b> deixa passar algumas <b class="tm">frequências</b> (alturas) e remove outras. A borda é a <b class="tm">frequência de corte fc</b>; a nitidez, o <b class="tm">fator Q</b>. Equalizadores, voz de telefone, pedal wah e redução de ruído são filtros.',
    '<b class="tm">滤波器</b>只让某些<b class="tm">频率</b>（音高）通过或把它们削掉。分界的频率叫<b class="tm">截止频率 fc</b>，尖锐程度叫<b class="tm">Q 值</b>。均衡器、电话音、哇音踏板、降噪都是滤波器。'),
  lfType: L5('フィルタの種類', 'Filter type', 'Tipo de filtro', 'Tipo de filtro', '滤波器类型'),
  ftLp: L5('ローパス（LPF）：高い音を削る', 'Low-pass (LPF): removes highs', 'Paso bajo (LPF): quita agudos', 'Passa-baixa (LPF): remove agudos', '低通（LPF）：削掉高音'),
  ftHp: L5('ハイパス（HPF）：低い音を削る', 'High-pass (HPF): removes lows', 'Paso alto (HPF): quita graves', 'Passa-alta (HPF): remove graves', '高通（HPF）：削掉低音'),
  ftBp: L5('バンドパス（BPF）：fc付近だけ通す', 'Band-pass (BPF): only around fc', 'Paso banda (BPF): solo cerca de fc', 'Passa-banda (BPF): só perto de fc', '带通（BPF）：只通过 fc 附近'),
  ftNo: L5('ノッチ：fc付近だけ消す', 'Notch: removes around fc', 'Notch: quita cerca de fc', 'Notch: remove perto de fc', '陷波：只削掉 fc 附近'),
  ftPk: L5('ピーキング（EQ）：fc付近を増減', 'Peaking (EQ): boost/cut around fc', 'Peaking (EQ): sube/baja cerca de fc', 'Peaking (EQ): realça/corta perto de fc', '峰值（EQ）：增减 fc 附近'),
  lfFc: L5('カットオフ / 中心周波数 fc', 'Cut-off / centre frequency fc', 'Frecuencia de corte / central fc', 'Frequência de corte / central fc', '截止 / 中心频率 fc'),
  lfQ: L5('Q値（大きいほど鋭い）', 'Q (higher = sharper)', 'Q (más = más agudo)', 'Q (maior = mais estreito)', 'Q 值（越大越尖锐）'),
  lfG: L5('ゲイン（ピーキング用）', 'Gain (peaking)', 'Ganancia (peaking)', 'Ganho (peaking)', '增益（峰值用）'),
  lfLfo: L5('fc を自動でゆらす（LFO）', 'Wobble fc automatically (LFO)', 'Mover fc solo (LFO)', 'Oscilar fc sozinho (LFO)', '自动摆动 fc（LFO）'),
  lfRate: L5('LFO の速さ', 'LFO rate', 'Velocidad del LFO', 'Velocidade do LFO', 'LFO 速度'),
  kvBw: L5('通る帯域の幅', 'Bandwidth', 'Ancho de banda', 'Largura de banda', '带宽'),
  kvSlope: L5('傾き（2次フィルタ）', 'Slope (2nd order)', 'Pendiente (2.º orden)', 'Inclinação (2.ª ordem)', '斜率（二阶）'),
  try1a: L5('電話の声：BPF 1kHz・Q 0.6（300〜3400Hz だけ通す）', 'Telephone voice: BPF 1 kHz, Q 0.6 (only 300–3400 Hz)', 'Voz telefónica: BPF 1 kHz, Q 0,6 (solo 300–3400 Hz)', 'Voz de telefone: BPF 1 kHz, Q 0,6 (só 300–3400 Hz)', '电话音：BPF 1kHz、Q 0.6（只通过 300–3400Hz）'),
  try1b: L5('ワウワウ：BPF・Q 8 で fc を LFO でゆらす', 'Wah-wah: BPF, Q 8, wobble fc with the LFO', 'Wah-wah: BPF, Q 8, fc con LFO', 'Wah-wah: BPF, Q 8, fc com LFO', '哇音：BPF、Q 8，用 LFO 摆动 fc'),
  try1c: L5('壁ごしの音楽：LPF 300Hz', 'Music through a wall: LPF 300 Hz', 'Música tras la pared: LPF 300 Hz', 'Música através da parede: LPF 300 Hz', '隔墙的音乐：LPF 300Hz'),
  try1d: L5('ノイズから1音だけ取り出す：ノイズ＋BPF・Q 30', 'Pull one pitch out of noise: noise + BPF, Q 30', 'Sacar un tono del ruido: ruido + BPF, Q 30', 'Tirar uma nota do ruído: ruído + BPF, Q 30', '从噪声中取出一个音：噪声 + BPF、Q 30'),
  try1e: L5('スイープでノッチの「穴」を聞く：1kHz・Q 4', 'Hear the notch "hole" with a sweep: 1 kHz, Q 4', 'Oír el «hueco» del notch con barrido: 1 kHz, Q 4', 'Ouvir o "buraco" do notch com varredura: 1 kHz, Q 4', '用扫频听陷波的"洞"：1kHz、Q 4'),
  gF1: L5('周波数（Hz）', 'Frequency (Hz)', 'Frecuencia (Hz)', 'Frequência (Hz)', '频率（Hz）'),
  gF1d: L5('1秒に何回ふるえるか。人に聞こえるのはおよそ20Hz〜20kHz。2倍で1オクターブ上がる', 'Vibrations per second. People hear roughly 20 Hz–20 kHz; doubling is one octave up', 'Vibraciones por segundo. Oímos ~20 Hz–20 kHz; el doble es una octava más', 'Vibrações por segundo. Ouvimos ~20 Hz–20 kHz; o dobro é uma oitava acima', '每秒振动的次数。人耳约能听到 20Hz–20kHz，翻倍就高一个八度'),
  gF2: L5('カットオフ周波数（−3dB点）', 'Cut-off frequency (−3 dB point)', 'Frecuencia de corte (punto −3 dB)', 'Frequência de corte (ponto −3 dB)', '截止频率（−3dB 点）'),
  gF2d: L5('強さが約0.7倍（−3dB、エネルギー半分）になる境目の周波数', 'Where the level drops to about 0.7× (−3 dB, half the power)', 'Donde el nivel baja a ~0,7× (−3 dB, mitad de potencia)', 'Onde o nível cai para ~0,7× (−3 dB, metade da potência)', '强度降到约 0.7 倍（−3dB，能量减半）的分界频率'),
  gF3: L5('Q値', 'Q factor', 'Factor Q', 'Fator Q', 'Q 值'),
  gF3d: L5('中心周波数 ÷ 帯域幅。大きいほど狭く鋭い山（谷）になる。LPF/HPFでは境目の「盛り上がり（共振）」', 'Centre frequency ÷ bandwidth. Higher = narrower, sharper peak (or dip). In LPF/HPF it is the resonant bump at the edge', 'Frecuencia central ÷ ancho de banda. Más alto = pico más estrecho. En LPF/HPF es la resonancia del borde', 'Frequência central ÷ largura de banda. Maior = pico mais estreito. Em LPF/HPF é a ressonância na borda', '中心频率 ÷ 带宽。越大越窄越尖。LPF/HPF 中表示边界处的"共振凸起"'),
  gF4: L5('dB（デシベル）', 'dB (decibel)', 'dB (decibelio)', 'dB (decibel)', 'dB（分贝）'),
  gF4d: L5('強さの比を対数で表す単位。+6dB で振幅2倍、−20dB で1/10', 'A log unit for ratios of level: +6 dB doubles the amplitude, −20 dB is 1/10', 'Unidad logarítmica: +6 dB duplica la amplitud, −20 dB es 1/10', 'Unidade logarítmica: +6 dB dobra a amplitude, −20 dB é 1/10', '用对数表示强度比的单位。+6dB 振幅翻倍，−20dB 为 1/10'),
  gF5: L5('2次フィルタ（バイクアッド）', 'Second-order filter (biquad)', 'Filtro de 2.º orden (biquad)', 'Filtro de 2.ª ordem (biquad)', '二阶滤波器（双二阶）'),
  gF5d: L5('直前2つの入力と出力から計算するフィルタ。境目より先は1オクターブごとに12dB下がる。ここで使っているもの', 'Computed from the last two inputs and outputs; beyond the edge it falls 12 dB per octave. This lab uses it', 'Se calcula con las dos últimas entradas y salidas; cae 12 dB por octava. Es el que se usa aquí', 'Calculado com as duas últimas entradas e saídas; cai 12 dB por oitava. É o usado aqui', '由前两个输入和输出计算的滤波器，边界外每倍频程下降 12dB。本实验使用的就是它'),
  gF6: L5('LFO（低周波発振器）', 'LFO (low-frequency oscillator)', 'LFO (oscilador de baja frecuencia)', 'LFO (oscilador de baixa frequência)', 'LFO（低频振荡器）'),
  gF6d: L5('耳には聞こえないほどゆっくりした波で、別のパラメータを周期的に動かす仕組み', 'A very slow wave used to move another setting back and forth', 'Una onda muy lenta que mueve otro parámetro de forma periódica', 'Uma onda muito lenta que move outro parâmetro periodicamente', '用很慢的波周期性地改变其他参数'),
  // step 2
  ex2: L5('マイクの電気信号をコンピュータに入れるには、一定間隔で値を測る<b class="tm">標本化（サンプリング）</b>と、値を決まった段数に丸める<b class="tm">量子化</b>が必要です。1秒に測る回数が<b class="tm">サンプリング周波数</b>、段数を決めるのが<b class="tm">ビット深度</b>。サンプリング周波数の半分（<b class="tm">ナイキスト周波数</b>）より高い音は正しく記録できず、別の低い音に化けます（<b class="tm">エイリアシング</b>）。',
    'To store sound, a computer measures it at regular times (<b class="tm">sampling</b>) and rounds each value to a fixed set of steps (<b class="tm">quantisation</b>). Measurements per second = <b class="tm">sampling rate</b>; the number of steps comes from the <b class="tm">bit depth</b>. Sounds above half the sampling rate (the <b class="tm">Nyquist frequency</b>) cannot be stored and turn into false lower tones (<b class="tm">aliasing</b>).',
    'Para guardar sonido se mide a intervalos regulares (<b class="tm">muestreo</b>) y cada valor se redondea a escalones fijos (<b class="tm">cuantización</b>). Medidas por segundo = <b class="tm">frecuencia de muestreo</b>; los escalones dependen de la <b class="tm">profundidad de bits</b>. Lo que supera la mitad (la <b class="tm">frecuencia de Nyquist</b>) se convierte en tonos falsos más graves (<b class="tm">aliasing</b>).',
    'Para guardar o som, ele é medido em intervalos regulares (<b class="tm">amostragem</b>) e cada valor é arredondado a degraus fixos (<b class="tm">quantização</b>). Medidas por segundo = <b class="tm">taxa de amostragem</b>; os degraus dependem da <b class="tm">profundidade de bits</b>. O que passa da metade (a <b class="tm">frequência de Nyquist</b>) vira tons falsos mais graves (<b class="tm">aliasing</b>).',
    '要把声音存进电脑，需要每隔一定时间测量一次（<b class="tm">采样</b>），并把数值舍入到固定的台阶（<b class="tm">量化</b>）。每秒测量次数叫<b class="tm">采样率</b>，台阶数由<b class="tm">位深</b>决定。高于采样率一半（<b class="tm">奈奎斯特频率</b>）的声音无法正确记录，会变成别的低音（<b class="tm">混叠</b>）。'),
  ldSr: L5('サンプリング周波数', 'Sampling rate', 'Frecuencia de muestreo', 'Taxa de amostragem', '采样率'),
  ldBits: L5('ビット深度（量子化ビット数）', 'Bit depth', 'Profundidad de bits', 'Profundidade de bits', '位深（量化位数）'),
  ldAa: L5('アンチエイリアスフィルタ（先に高い音を削る）', 'Anti-alias filter (remove highs first)', 'Filtro antialiasing (quitar agudos antes)', 'Filtro anti-aliasing (remover agudos antes)', '抗混叠滤波器（先削掉高音）'),
  ldDither: L5('ディザ（わざと小さな雑音を足す）', 'Dither (add a tiny noise on purpose)', 'Dither (añadir un ruido mínimo a propósito)', 'Dither (somar um ruído mínimo de propósito)', '抖动（故意加入微小噪声）'),
  kvNyq: L5('ナイキスト周波数', 'Nyquist frequency', 'Frecuencia de Nyquist', 'Frequência de Nyquist', '奈奎斯特频率'),
  kvLv: L5('量子化の段数', 'Quantisation levels', 'Niveles de cuantización', 'Níveis de quantização', '量化级数'),
  kvSnrT: L5('理論 SN比（6.02×ビット+1.76）', 'Theoretical SNR (6.02×bits + 1.76)', 'SNR teórica (6,02×bits + 1,76)', 'SNR teórica (6,02×bits + 1,76)', '理论信噪比（6.02×位数+1.76）'),
  kvSnr: L5('実際の SN比（元の音との差）', 'Measured SNR (vs original)', 'SNR medida (vs original)', 'SNR medida (vs original)', '实测信噪比（与原声之差）'),
  kvRate: L5('データ量（モノラル）', 'Data rate (mono)', 'Tasa de datos (mono)', 'Taxa de dados (mono)', '数据量（单声道）'),
  try2a: L5('スイープ＋8kHz・アンチエイリアスなし：途中で音程が下がる！', 'Sweep + 8 kHz, no anti-alias: the pitch turns back down!', 'Barrido + 8 kHz, sin antialiasing: ¡el tono vuelve a bajar!', 'Varredura + 8 kHz, sem anti-aliasing: o tom volta a descer!', '扫频 + 8kHz、无抗混叠：音调中途反而下降！'),
  try2b: L5('同じ条件でアンチエイリアスをオン：化けた音が消える', 'Same, with anti-alias on: the false tones vanish', 'Igual con antialiasing: desaparecen los tonos falsos', 'Igual com anti-aliasing: os tons falsos somem', '同样条件打开抗混叠：混叠音消失'),
  try2c: L5('レトロゲーム機の音：11kHz・8bit', 'Retro console: 11 kHz, 8 bit', 'Consola retro: 11 kHz, 8 bits', 'Console retrô: 11 kHz, 8 bits', '复古游戏机：11kHz、8bit'),
  try2d: L5('3bit：ザラザラした量子化ノイズ → ディザで「サー」に変わる', '3 bit: gritty quantisation noise → dither turns it into soft hiss', '3 bits: ruido de cuantización áspero → con dither se vuelve un siseo suave', '3 bits: ruído de quantização áspero → com dither vira um chiado suave', '3bit：粗糙的量化噪声 → 抖动后变成柔和的"沙沙"声'),
  gD1: L5('標本化（サンプリング）', 'Sampling', 'Muestreo', 'Amostragem', '采样'),
  gD1d: L5('連続した波を一定の間隔で測って数値の列にすること。CDは1秒に44,100回', 'Measuring a continuous wave at fixed intervals. CDs do it 44,100 times a second', 'Medir una onda continua a intervalos fijos. El CD lo hace 44.100 veces por segundo', 'Medir uma onda contínua em intervalos fixos. O CD faz 44.100 vezes por segundo', '以固定间隔测量连续的波，变成一串数字。CD 每秒 44,100 次'),
  gD2: L5('標本化定理（ナイキスト・シャノン）', 'Sampling theorem (Nyquist–Shannon)', 'Teorema de muestreo (Nyquist–Shannon)', 'Teorema da amostragem (Nyquist–Shannon)', '采样定理（奈奎斯特–香农）'),
  gD2d: L5('サンプリング周波数の半分より低い成分だけなら、元の波を完全に復元できる', 'If every component is below half the sampling rate, the wave can be rebuilt exactly', 'Si todo está por debajo de la mitad de la frecuencia de muestreo, la onda se reconstruye exactamente', 'Se tudo estiver abaixo da metade da taxa, a onda pode ser reconstruída exatamente', '只要所有成分都低于采样率的一半，就能完全还原原来的波'),
  gD3: L5('エイリアシング（折り返し）', 'Aliasing (folding)', 'Aliasing (plegado)', 'Aliasing (dobramento)', '混叠（折叠）'),
  gD3d: L5('ナイキスト周波数を超えた音が、鏡に映ったように低い周波数へ折り返して聞こえる現象。車輪が逆回りに見えるのと同じ', 'Tones above Nyquist fold back to lower frequencies, like a mirror. The same effect makes wheels look like they spin backwards on video', 'Los tonos sobre Nyquist se pliegan hacia frecuencias bajas, como un espejo. Por eso las ruedas parecen girar al revés en vídeo', 'Tons acima de Nyquist se dobram para frequências baixas, como um espelho. É por isso que rodas parecem girar ao contrário em vídeo', '超过奈奎斯特频率的音会像镜子一样折回到低频。视频里车轮看起来倒转也是同一现象'),
  gD4: L5('量子化・量子化ノイズ', 'Quantisation & quantisation noise', 'Cuantización y ruido de cuantización', 'Quantização e ruído de quantização', '量化与量化噪声'),
  gD4d: L5('値を段々に丸めること。丸めた誤差は雑音として聞こえる。1ビット増えるごとに段数は2倍、雑音は約6dB小さくなる', 'Rounding values to steps. The rounding error is heard as noise; each extra bit doubles the steps and lowers the noise by ~6 dB', 'Redondear a escalones. El error se oye como ruido; cada bit extra duplica los escalones y baja el ruido ~6 dB', 'Arredondar em degraus. O erro é ouvido como ruído; cada bit extra dobra os degraus e baixa o ruído ~6 dB', '把数值舍入成台阶。舍入误差听起来是噪声；每多 1 位台阶翻倍，噪声约小 6dB'),
  gD5: L5('ディザ', 'Dither', 'Dither', 'Dither', '抖动'),
  gD5d: L5('丸める前にごく小さな雑音を足すと、規則的でギザギザした歪みが、耳ざわりの少ない一様な雑音に変わる', 'Adding a tiny noise before rounding turns harsh, patterned distortion into smooth, even noise', 'Un ruido mínimo antes de redondear convierte la distorsión áspera en un ruido suave y uniforme', 'Um ruído mínimo antes de arredondar transforma a distorção áspera em ruído suave e uniforme', '在舍入前加入极小的噪声，可把刺耳的规则失真变成均匀柔和的噪声'),
  gD6: L5('SN比（信号対雑音比）', 'SNR (signal-to-noise ratio)', 'SNR (relación señal/ruido)', 'SNR (relação sinal/ruído)', '信噪比（SNR）'),
  gD6d: L5('信号と雑音の強さの比（dB）。CD（16bit）は約98dB', 'Signal level over noise level, in dB. A 16-bit CD reaches about 98 dB', 'Nivel de señal sobre ruido, en dB. Un CD de 16 bits llega a ~98 dB', 'Nível do sinal sobre o ruído, em dB. Um CD de 16 bits chega a ~98 dB', '信号与噪声强度之比（dB）。16 位 CD 约 98dB'),
  // step 3
  ex3: L5('MP3やAACは、音を短い区間に切って周波数に分け（<b class="tm">STFT</b>／実際は<b class="tm">MDCT</b>）、<b class="tm">心理音響モデル</b>で「人に聞こえにくい成分」を判断して削ったり粗く記録したりします。大きな音のすぐ近くの小さな音は聞こえない（<b class="tm">マスキング</b>）、とても高い音や小さすぎる音は聞こえない（<b class="tm">最小可聴値</b>）、という耳の性質を使っています。',
    'MP3 and AAC cut sound into short slices, split each into frequencies (<b class="tm">STFT</b>; really the <b class="tm">MDCT</b>) and use a <b class="tm">psychoacoustic model</b> to decide what you can barely hear, then drop it or store it coarsely. Quiet sounds next to loud ones are hidden (<b class="tm">masking</b>), and very high or very soft sounds fall below the <b class="tm">threshold of hearing</b>.',
    'MP3 y AAC cortan el sonido en trozos, los separan en frecuencias (<b class="tm">STFT</b>; en realidad <b class="tm">MDCT</b>) y con un <b class="tm">modelo psicoacústico</b> deciden qué apenas se oye para quitarlo o guardarlo con menos precisión. Lo suave junto a lo fuerte queda oculto (<b class="tm">enmascaramiento</b>) y lo muy agudo o muy débil queda bajo el <b class="tm">umbral de audición</b>.',
    'MP3 e AAC cortam o som em pedaços, separam em frequências (<b class="tm">STFT</b>; na prática <b class="tm">MDCT</b>) e com um <b class="tm">modelo psicoacústico</b> decidem o que mal se ouve, para remover ou guardar com menos precisão. Sons fracos perto de fortes ficam escondidos (<b class="tm">mascaramento</b>), e os muito agudos ou fracos ficam abaixo do <b class="tm">limiar de audição</b>.',
    'MP3 和 AAC 把声音切成短片段并分解成频率（<b class="tm">STFT</b>，实际是 <b class="tm">MDCT</b>），再用<b class="tm">心理声学模型</b>判断"人几乎听不到的成分"，将其删除或粗略记录。它利用了耳朵的特性：大音旁边的小音听不到（<b class="tm">掩蔽</b>），太高或太小的音听不到（<b class="tm">绝对听阈</b>）。'),
  lcMode: L5('方式', 'Method', 'Método', 'Método', '方式'),
  lcTop: L5('強い成分だけ残す', 'Strongest only', 'Solo lo más fuerte', 'Só o mais forte', '只留最强成分'),
  lcMp3: L5('MP3風（心理音響）', 'MP3-style (psychoacoustic)', 'Estilo MP3 (psicoacústico)', 'Estilo MP3 (psicoacústico)', 'MP3 风格（心理声学）'),
  lcK: L5('1区間に残す成分の数（1025個中）', 'Components kept per slice (of 1025)', 'Componentes por trozo (de 1025)', 'Componentes por pedaço (de 1025)', '每段保留的成分数（共 1025 个）'),
  lcBr: L5('ビットレート（目安）', 'Bit rate (approx.)', 'Tasa de bits (aprox.)', 'Taxa de bits (aprox.)', '码率（参考）'),
  lcMask: L5('マスキングの強さ', 'Masking strength', 'Fuerza del enmascaramiento', 'Força do mascaramento', '掩蔽强度'),
  lcNote: L5('MP3の考え方を簡略化した再現です（本物のMP3エンコーダーではありません）。', 'A simplified take on the MP3 idea, not a real MP3 encoder.', 'Versión simplificada de la idea de MP3, no un codificador real.', 'Versão simplificada da ideia do MP3, não um codificador real.', '这是对 MP3 思路的简化再现，并非真正的 MP3 编码器。'),
  kvKept: L5('残った成分', 'Components kept', 'Componentes conservados', 'Componentes mantidos', '保留的成分'),
  kvCut: L5('ここより高い音は削除', 'Removed above', 'Se quita por encima de', 'Removido acima de', '高于此处删除'),
  kvRatio: L5('CD（1411kbps）に対して', 'Versus CD (1411 kbps)', 'Frente a CD (1411 kbps)', 'Comparado ao CD (1411 kbps)', '相对 CD（1411kbps）'),
  try3a: L5('8成分だけ：それでもメロディーはわかる', 'Only 8 components: the melody survives', 'Solo 8 componentes: la melodía se reconoce', 'Só 8 componentes: a melodia sobrevive', '只留 8 个成分：旋律依然能听出'),
  try3b: L5('32kbps：シャラシャラした「金魚鉢」ノイズ', '32 kbps: the swirly "underwater" artefacts', '32 kbps: artefactos «submarinos»', '32 kbps: artefatos "submarinos"', '32kbps：叮叮当当的"金鱼缸"噪声'),
  try3c: L5('マスキングを強く：大きな音に隠れた成分がごっそり消える', 'Strong masking: parts hidden by loud sounds disappear', 'Enmascaramiento fuerte: desaparece lo oculto tras sonidos fuertes', 'Mascaramento forte: some o que se esconde atrás dos sons altos', '强掩蔽：被大音掩盖的成分大量消失'),
  gC1: L5('STFT（短時間フーリエ変換）', 'STFT (short-time Fourier transform)', 'STFT (transformada de Fourier de tiempo corto)', 'STFT (transformada de Fourier de tempo curto)', 'STFT（短时傅里叶变换）'),
  gC1d: L5('窓関数で短い区間を切り出し、区間ごとにフーリエ変換する。ここでは2048サンプル（約46ms）・半分ずつ重ねる', 'Cut short windows and Fourier-transform each. Here: 2048 samples (~46 ms), 50 % overlap', 'Cortar ventanas cortas y transformar cada una. Aquí: 2048 muestras (~46 ms), 50 % de solape', 'Cortar janelas curtas e transformar cada uma. Aqui: 2048 amostras (~46 ms), 50 % de sobreposição', '用窗函数截取短片段，逐段做傅里叶变换。这里是 2048 个样本（约 46ms），重叠一半'),
  gC2: L5('MDCT（修正離散コサイン変換）', 'MDCT (modified discrete cosine transform)', 'MDCT (transformada de coseno discreta modificada)', 'MDCT (transformada de cosseno discreta modificada)', 'MDCT（改进离散余弦变换）'),
  gC2d: L5('MP3・AAC・Opusが使う変換。区間を重ねても余分なデータが増えない', 'The transform used by MP3, AAC and Opus; overlapping slices add no extra data', 'La transformada de MP3, AAC y Opus; el solape no añade datos', 'A transformada de MP3, AAC e Opus; a sobreposição não acrescenta dados', 'MP3、AAC、Opus 使用的变换，重叠也不会增加数据量'),
  gC3: L5('マスキング', 'Masking', 'Enmascaramiento', 'Mascaramento', '掩蔽'),
  gC3d: L5('大きな音の近くの周波数にある小さな音は聞こえない。その分は記録しなくてよい', 'A soft sound near a loud one in frequency is not heard, so it need not be stored', 'Un sonido suave cerca de uno fuerte no se oye, así que no hace falta guardarlo', 'Um som fraco perto de um forte não é ouvido, então não precisa ser guardado', '在大音附近频率上的小音听不到，因此不必记录'),
  gC4: L5('ビットレート', 'Bit rate', 'Tasa de bits', 'Taxa de bits', '码率'),
  gC4d: L5('1秒あたりのデータ量（kbps）。CDは1411kbps、MP3は128〜320kbpsが一般的', 'Data per second (kbps). CD is 1411 kbps; MP3 is usually 128–320 kbps', 'Datos por segundo (kbps). CD: 1411 kbps; MP3: 128–320 kbps', 'Dados por segundo (kbps). CD: 1411 kbps; MP3: 128–320 kbps', '每秒的数据量（kbps）。CD 为 1411kbps，MP3 一般为 128–320kbps'),
  laErr: L5('この音声は読み込めませんでした', 'Could not read this audio', 'No se pudo leer el audio', 'Não foi possível ler o áudio', '无法读取此音频'),
  laLen: L5('最初の {s} 秒を使います', 'Using the first {s} s', 'Se usan los primeros {s} s', 'Usando os primeiros {s} s', '使用前 {s} 秒'),
};

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T } = api;
  const NF = 2048, HOP = 1024, MAXS = 20, FMIN = 20;
  const SRS = [44100, 32000, 22050, 16000, 11025, 8000, 6000, 4000, 2000];
  const BR = [8, 16, 32, 64, 128, 192, 320];
  const P = { step: 0, src: 'tune', type: 'lowpass', fc: 1200, q: 1, gain: 9, lfo: false, lfoRate: .6, sr: 0, bits: 16, aa: false, dither: false, cmode: 'mp3', k: 24, br: 3, mask: 1 };
  let ac = null, nodes = null, rate = 44100, x = null, cur = null, frames = null, playNode = null, t0 = 0, playing = false, bypass = false, raf = 0, pend = 0, staticSpec = null;
  const win = new Float64Array(NF);
  for (let i = 0; i < NF; i++) win[i] = Math.sqrt(.5 - .5 * Math.cos(2 * Math.PI * i / NF)); // sqrt-Hann, 50 % overlap -> perfect rebuild
  const fcOf = (v) => Math.round(FMIN * Math.pow(1000, v / 1000)); // 20 Hz .. 20 kHz
  const vOf = (f) => Math.round(Math.log(f / FMIN) / Math.log(1000) * 1000);
  const qOf = (v) => +(Math.pow(10, v / 500 - 1)).toFixed(2); // slider 0..1300 -> Q 0.1..40
  const vQ = (q) => Math.round((Math.log10(q) + 1) * 500);
  const kOf = (v) => Math.max(1, Math.round(Math.pow(1025, v / 1000)));
  const fmtHz = (f) => (f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 1 : 2) + ' kHz' : Math.round(f) + ' Hz');

  view.innerHTML = `
    ${stepBar('aSteps', ['la1', 'la2', 'la3'])}
    <div class="lrow">
      <label class="vh" for="aSrc" data-i="laSrc"></label>
      <select id="aSrc"><option value="tune" data-i="srcTune"></option><option value="voice" data-i="srcVoice"></option><option value="sweep" data-i="srcSweep"></option><option value="noise" data-i="srcNoise"></option></select>
      <button class="btn" type="button" id="aPick"><span data-i="laPick"></span></button>
      <input type="file" id="aFile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" hidden>
      <button class="btn pri" type="button" id="aPlay"><svg class="i"><use href="#i-play"/></svg><span data-i="laPlay"></span></button>
      <button class="btn tg" type="button" id="aBy" aria-pressed="false"><span data-i="laBypass"></span></button>
    </div>
    <small data-i="laVol"></small>
    <figure><figcaption><b data-i="laSpec"></b><span id="aSpecH" data-i="laSpecH"></span></figcaption><canvas id="aSp" width="960" height="320" style="touch-action:none"></canvas><small id="aDrag" data-i="laDrag"></small></figure>
    <figure id="aWaveF"><figcaption><b data-i="laWave"></b><span data-i="laWaveH"></span></figcaption><canvas id="aWv" width="960" height="200"></canvas></figure>
    <figure id="aSgO" hidden><figcaption><b data-i="laSpecO"></b><span data-i="laAxis"></span></figcaption><canvas id="aSO" width="960" height="220"></canvas></figure>
    <figure id="aSgP" hidden><figcaption><b data-i="laSpecP"></b><span id="aLen"></span></figcaption><canvas id="aSP" width="960" height="220"></canvas></figure>`;
  side.innerHTML = `
    <div class="lsec" id="aS0">
      <p class="expl" data-i-html="ex1"></p>
      <div class="fld"><div class="fh"><label for="aType" data-i="lfType"></label></div>
        <select id="aType"><option value="lowpass" data-i="ftLp"></option><option value="highpass" data-i="ftHp"></option><option value="bandpass" data-i="ftBp"></option><option value="notch" data-i="ftNo"></option><option value="peaking" data-i="ftPk"></option></select></div>
      ${slider('afc', 'lfFc', 0, 1000, 1, vOf(P.fc), v => fmtHz(fcOf(v)))}
      ${slider('aq', 'lfQ', 0, 1300, 1, vQ(P.q), v => qOf(v))}
      <div id="aGW">${slider('ag', 'lfG', -24, 24, 1, P.gain, v => (v > 0 ? '+' : '') + v + ' dB')}</div>
      <label class="chk"><input type="checkbox" id="aLfo"><span data-i="lfLfo"></span></label>
      <div id="aLfoW" hidden>${slider('alr', 'lfRate', 1, 100, 1, 6, v => (v / 10).toFixed(1) + ' Hz')}</div>
      <div class="kv" id="aK0"></div>
      ${tryBox([['try1a', 'tel'], ['try1b', 'wah'], ['try1c', 'wall'], ['try1d', 'pick'], ['try1e', 'notch']])}
      ${glossary([['gF1', 'gF1d'], ['gF2', 'gF2d'], ['gF3', 'gF3d'], ['gF4', 'gF4d'], ['gF5', 'gF5d'], ['gF6', 'gF6d']])}
    </div>
    <div class="lsec" id="aS1" hidden>
      <p class="expl" data-i-html="ex2"></p>
      ${slider('asr', 'ldSr', 0, SRS.length - 1, 1, 0, v => (SRS[v] / 1000) + ' kHz')}
      ${slider('abits', 'ldBits', 1, 16, 1, 16, v => v + ' bit')}
      <label class="chk"><input type="checkbox" id="aAa"><span data-i="ldAa"></span></label>
      <label class="chk"><input type="checkbox" id="aDi"><span data-i="ldDither"></span></label>
      <div class="kv" id="aK1"></div>
      ${tryBox([['try2a', 'alias'], ['try2b', 'aa'], ['try2c', 'retro'], ['try2d', 'bits3']])}
      ${glossary([['gD1', 'gD1d'], ['gD2', 'gD2d'], ['gD3', 'gD3d'], ['gD4', 'gD4d'], ['gD5', 'gD5d'], ['gD6', 'gD6d']])}
    </div>
    <div class="lsec" id="aS2" hidden>
      <p class="expl" data-i-html="ex3"></p>
      <div class="fld"><div class="fh"><span class="lab2" data-i="lcMode"></span></div>
        <div class="seg2" id="aMode"><button type="button" data-v="mp3" aria-pressed="true"><span data-i="lcMp3"></span></button><button type="button" data-v="top" aria-pressed="false"><span data-i="lcTop"></span></button></div></div>
      <div id="aMp3">${slider('abr', 'lcBr', 0, 6, 1, P.br, v => BR[v] + ' kbps')}${slider('am', 'lcMask', 0, 3, 1, P.mask, v => ['0', '1', '2', '3'][v])}</div>
      <div id="aTop" hidden>${slider('ak', 'lcK', 0, 1000, 1, 458, kOf)}</div>
      <div class="kv" id="aK2"></div>
      <p class="note" data-i="lcNote"></p>
      ${tryBox([['try3a', 'k8'], ['try3b', 'b32'], ['try3c', 'mask']])}
      ${glossary([['gC1', 'gC1d'], ['gC2', 'gC2d'], ['gC3', 'gC3d'], ['gC4', 'gC4d']])}
    </div>
    <p class="note" data-i="localOnly"></p>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);

  // ---------- audio graph: source -> biquad (+LFO) -> analyser -> gain -> out
  function ctx() {
    if (ac) return ac;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const filt = ac.createBiquadFilter(), an = ac.createAnalyser(), out = ac.createGain(), lfo = ac.createOscillator(), lfoG = ac.createGain();
    an.fftSize = 8192; an.smoothingTimeConstant = .72; out.gain.value = .7;
    lfo.frequency.value = P.lfoRate; lfoG.gain.value = 0; lfo.connect(lfoG).connect(filt.frequency); lfo.start();
    filt.connect(an).connect(out).connect(ac.destination);
    nodes = { filt, an, out, lfo, lfoG };
    applyFilter();
    return ac;
  }
  function applyFilter() {
    if (!nodes) return;
    const { filt, lfo, lfoG } = nodes, on = P.step === 0 && !bypass, now = ac.currentTime;
    filt.type = on ? P.type : 'peaking';
    filt.frequency.setTargetAtTime(P.fc, now, .015);
    filt.Q.setTargetAtTime(on ? P.q : 1, now, .015);
    filt.gain.setTargetAtTime(on && P.type === 'peaking' ? P.gain : 0, now, .015);
    lfo.frequency.setTargetAtTime(P.lfoRate, now, .02);
    lfoG.gain.setTargetAtTime(on && P.lfo ? P.fc * .75 : 0, now, .02);
  }

  // ---------- sources
  function synth(kind) {
    rate = 44100;
    const secs = kind === 'tune' ? 8 : 6, n = rate * secs, y = new Float32Array(n);
    if (kind === 'tune') {
      const mel = [0, 4, 7, 12, 11, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, 0], bass = [0, 0, -5, -5, -3, -3, -7, -7];
      const note = (f, s, d, amp, harm) => { const a = Math.floor(s * rate), b = Math.min(n, a + Math.floor(d * rate)); for (let i = a; i < b; i++) { const t = (i - a) / rate, env = Math.min(1, t * 60) * Math.exp(-t * 3.2); let v = 0; for (let h = 1; h <= harm; h++) v += Math.sin(2 * Math.PI * f * h * t) / (h * h * .6 + .4); y[i] += amp * env * v; } };
      mel.forEach((m, i) => note(440 * Math.pow(2, m / 12), i * .5, .55, .22, 8));
      bass.forEach((m, i) => note(110 * Math.pow(2, m / 12), i, 1, .25, 4));
      for (let b = 0; b < 16; b++) { const a = Math.floor(b * .5 * rate); let seed = b * 999 + 1; for (let i = 0; i < 3000; i++) { seed = (seed * 16807) % 2147483647; y[a + 11025 + i] += (seed / 2147483647 - .5) * .35 * Math.exp(-i / 500); } }
    } else if (kind === 'noise') {
      let seed = 12345; for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; y[i] = (seed / 2147483647 - .5) * .5; }
    } else if (kind === 'sweep') {
      // exponential sine sweep 50 Hz -> 20 kHz
      const f0 = 50, f1 = 20000, K = Math.log(f1 / f0);
      for (let i = 0; i < n; i++) { const t = i / n; y[i] = .4 * Math.sin(2 * Math.PI * f0 * secs / K * (Math.exp(K * t) - 1)) * Math.min(1, i / 2000, (n - i) / 2000); }
    } else {
      // vowel-like buzz: glottal pulses through three formant resonances ("a" -> "i" -> "u")
      const vow = [[730, 1090, 2440], [270, 2290, 3010], [300, 870, 2240]], ph = { v: 0 };
      const st = [0, 0, 0].map(() => [0, 0]);
      for (let i = 0; i < n; i++) {
        const t = i / rate, f0 = 130 + 25 * Math.sin(t * 2.1);
        ph.v += f0 / rate; const src = ph.v % 1 < .08 ? 1 : 0;
        const seg = Math.min(2, Math.floor(t / secs * 3)), fr = vow[seg];
        let o = 0;
        for (let k = 0; k < 3; k++) {
          const r = Math.exp(-Math.PI * 90 / rate), w = 2 * Math.PI * fr[k] / rate, a1 = 2 * r * Math.cos(w), a2 = -r * r;
          const v = src * (1 - r) + a1 * st[k][0] + a2 * st[k][1]; st[k][1] = st[k][0]; st[k][0] = v; o += v / (k + 1);
        }
        y[i] = o;
      }
      let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(y[i])); for (let i = 0; i < n; i++) y[i] *= .5 / pk;
    }
    setSignal(y);
  }
  async function fromFile(f) {
    try {
      const buf = await f.arrayBuffer(), ab = await ctx().decodeAudioData(buf);
      rate = ab.sampleRate;
      const n = Math.min(ab.length, Math.floor(MAXS * rate)), y = new Float32Array(n);
      for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) y[i] += d[i] / ab.numberOfChannels; }
      setSignal(y);
      if (ab.length > n) api.toast(T('laLen', { s: MAXS }));
    } catch (e) { console.error(e); api.toast(T('laErr')); }
  }
  function setSignal(y) {
    x = y; frames = null;
    process(true);
  }

  // ---------- offline processing for steps 2 and 3
  function biq(y, f, q) {
    const w = 2 * Math.PI * f / rate, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al;
    const b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, b2 = b0, a1 = -2 * c / a0, a2 = (1 - al) / a0, o = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; }
    return o;
  }
  const srNow = () => Math.min(rate, SRS[P.sr]);
  function digitise() {
    let y = x;
    const sr = srNow();
    if (sr < rate) {
      if (P.aa) { const f = sr * .45; y = biq(biq(biq(biq(y, f, .5412), f, 1.3066), f, .5412), f, 1.3066); }
      const o = new Float32Array(y.length), stp = rate / sr;
      for (let i = 0; i < y.length; i++) o[i] = y[Math.floor(Math.floor(i / stp) * stp)];
      y = o;
    }
    if (P.bits < 16) {
      const L = Math.pow(2, P.bits - 1), o = new Float32Array(y.length);
      for (let i = 0; i < y.length; i++) {
        const d = P.dither ? (Math.random() - Math.random()) : 0;
        o[i] = Math.max(-1, Math.min(1, (Math.floor(y[i] * L + d) + .5) / L));
      }
      y = o;
    }
    return y;
  }
  function stft() {
    const nfr = Math.ceil((x.length + NF) / HOP) + 1;
    frames = [];
    for (let f = 0; f < nfr; f++) {
      const re = new Float64Array(NF), im = new Float64Array(NF), o = f * HOP - NF;
      for (let i = 0; i < NF; i++) { const j = o + i; re[i] = j >= 0 && j < x.length ? x[j] * win[i] : 0; }
      fft(re, im);
      frames.push([Float32Array.from(re), Float32Array.from(im)]);
    }
    spectro($('aSO'), frames.map(([re, im]) => mags(re, im)));
    $('aLen').textContent = (x.length / rate).toFixed(1) + ' s · ' + rate + ' Hz';
  }
  function mags(re, im) { const m = new Float32Array(NF / 2 + 1); for (let k = 0; k <= NF / 2; k++) m[k] = Math.hypot(re[k], im[k]); return m; }
  function compress() {
    if (!frames) stft();
    const H2 = NF / 2, out = new Float32Array(x.length), keepAll = [];
    let kept = 0, total = 0;
    const bi = P.br, cut = [3000, 4500, 7000, 11000, 16000, 19000, 20000][bi];
    const dyn = [24, 30, 38, 48, 60, 72, 92][bi], qdb = [6, 4.5, 3, 2, 1.2, .8, .3][bi], mk = [0, 14, 9, 5][P.mask];
    frames.forEach(([re0, im0], f) => {
      const m = mags(re0, im0), keep = new Uint8Array(H2 + 1);
      if (P.cmode === 'top') {
        const idx = Array.from({ length: H2 + 1 }, (_, k) => k).sort((a, b) => m[b] - m[a]);
        for (let i = 0; i < Math.min(P.k, idx.length); i++) if (m[idx[i]] > 1e-6) keep[idx[i]] = 1;
      } else {
        let mx = 0; for (let k = 0; k <= H2; k++) mx = Math.max(mx, m[k]);
        const floor = mx * Math.pow(10, -dyn / 20);
        // simple masking: a component is dropped when a much louder one sits close by in frequency
        const mask = new Float32Array(H2 + 1);
        if (mk) for (let k = 0; k <= H2; k++) { const w = 3 + Math.floor(k * .06), a = m[k] * Math.pow(10, -mk / 20); for (let j = Math.max(0, k - w); j <= Math.min(H2, k + w); j++) if (j !== k && a > mask[j]) mask[j] = a; }
        for (let k = 0; k <= H2; k++) keep[k] = k * rate / NF <= cut && m[k] >= floor && m[k] > 1e-5 && m[k] >= mask[k] ? 1 : 0;
      }
      const re = new Float64Array(NF), im = new Float64Array(NF);
      for (let k = 0; k <= H2; k++) {
        if (!keep[k]) continue;
        let gr = re0[k], gi = im0[k];
        if (P.cmode === 'mp3') { const db = 20 * Math.log10(m[k]), q = Math.round(db / qdb) * qdb, g = Math.pow(10, (q - db) / 20); gr *= g; gi *= g; }
        re[k] = gr; im[k] = gi;
        if (k && k < H2) { re[NF - k] = gr; im[NF - k] = -gi; }
        kept++;
      }
      total += H2 + 1; keepAll.push(keep);
      fft(re, im, true);
      const o = f * HOP - NF;
      for (let i = 0; i < NF; i++) { const j = o + i; if (j >= 0 && j < out.length) out[j] += re[i] / NF * win[i]; }
    });
    spectro($('aSP'), frames.map(([re, im], f) => { const m = mags(re, im), k = keepAll[f]; for (let i = 0; i < m.length; i++) if (!k[i]) m[i] = 0; return m; }));
    return { y: out, kept: kept / total, cut };
  }
  let stats3 = null;
  function process(now) {
    clearTimeout(pend);
    const go = () => {
      if (!x) return;
      if (P.step === 1) cur = digitise();
      else if (P.step === 2) { const r = compress(); cur = r.y; stats3 = r; }
      else cur = x;
      staticSpec = avgSpec(bypass ? x : cur);
      if (playing) restart();
      updStats();
    };
    if (now) go(); else pend = setTimeout(go, 90);
  }
  function avgSpec(y) {
    const N = 4096, acc = new Float64Array(N / 2), segs = Math.min(24, Math.floor(y.length / N));
    for (let s = 0; s < segs; s++) {
      const o = Math.floor(s * (y.length - N) / Math.max(1, segs - 1)), re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = y[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N));
      fft(re, im);
      for (let k = 0; k < N / 2; k++) acc[k] += (re[k] * re[k] + im[k] * im[k]);
    }
    const db = new Float32Array(N / 2);
    for (let k = 0; k < N / 2; k++) db[k] = 10 * Math.log10(acc[k] / Math.max(1, segs) / (N * N / 16) + 1e-14);
    return { db, N };
  }
  function snr(a, b) { let s = 0, e = 0; for (let i = 0; i < a.length; i++) { s += a[i] * a[i]; e += (a[i] - b[i]) ** 2; } return e ? 10 * Math.log10(s / e) : Infinity; }
  function updStats() {
    const kv = (rows) => rows.map(([k, v]) => `<span>${T(k)}</span><b>${v}</b>`).join('');
    if (P.step === 0) {
      const bw = 2 / Math.LN2 * Math.asinh(1 / (2 * P.q));
      $('aK0').innerHTML = kv([['lfFc', fmtHz(P.fc)], ['lfQ', P.q.toFixed(2)], ...(P.type === 'bandpass' || P.type === 'notch' || P.type === 'peaking' ? [['kvBw', bw.toFixed(2) + ' oct (' + fmtHz(P.fc * Math.pow(2, -bw / 2)) + '–' + fmtHz(P.fc * Math.pow(2, bw / 2)) + ')']] : [['kvSlope', '−12 dB/oct']])]);
    } else if (P.step === 1) {
      const sr = srNow(), s = cur && x ? snr(x, cur) : Infinity;
      $('aK1').innerHTML = kv([['kvNyq', fmtHz(sr / 2)], ['kvLv', Math.pow(2, P.bits).toLocaleString()], ['kvSnrT', (6.02 * P.bits + 1.76).toFixed(1) + ' dB'], ['kvSnr', isFinite(s) ? s.toFixed(1) + ' dB' : '∞'], ['kvRate', (sr * P.bits / 1000).toFixed(0) + ' kbps']]);
    } else if (stats3) {
      const s = snr(x, cur);
      $('aK2').innerHTML = kv([['kvKept', (stats3.kept * 100).toFixed(2) + '%'], ...(P.cmode === 'mp3' ? [['kvCut', fmtHz(stats3.cut)], ['kvRatio', (BR[P.br] / 1411 * 100).toFixed(1) + '%']] : []), ['kvSnr', s.toFixed(1) + ' dB']]);
    }
  }

  // ---------- playback
  function pos() { return playing && cur ? ((ac.currentTime - t0) % (cur.length / rate) + cur.length / rate) % (cur.length / rate) : .5; }
  function restart() { const p = pos(); stopNode(); startNode(p); }
  function startNode(at) {
    const a = ctx(); a.resume();
    const data = bypass ? x : cur, b = a.createBuffer(1, data.length, rate);
    b.copyToChannel(data, 0);
    playNode = a.createBufferSource(); playNode.buffer = b; playNode.loop = true;
    playNode.connect(nodes.filt);
    const off = Math.min(at || 0, data.length / rate - .01);
    playNode.start(0, off); t0 = a.currentTime - off;
  }
  function stopNode() { if (playNode) { try { playNode.stop(); } catch (e) { /* stopped */ } playNode.disconnect(); playNode = null; } }
  function setPlay(v) {
    if (v && !cur) return;
    playing = v;
    if (v) startNode(0); else stopNode();
    const b = $('aPlay'); b.querySelector('use').setAttribute('href', v ? '#i-pause' : '#i-play'); b.querySelector('span').textContent = T(v ? 'laStop' : 'laPlay');
  }

  // ---------- drawing
  const sp = $('aSp'), sg = sp.getContext('2d'), wv = $('aWv'), wg = wv.getContext('2d');
  const fMax = () => Math.min(20000, rate / 2);
  const fx = (f) => 56 + (sp.width - 70) * Math.log(f / FMIN) / Math.log(fMax() / FMIN);
  const xf = (px) => FMIN * Math.pow(fMax() / FMIN, (px - 56) / (sp.width - 70));
  const DBL = -110, DBH = -10, RL = -36, RH = 24;
  const yDb = (d) => 16 + (sp.height - 44) * (1 - (d - DBL) / (DBH - DBL));
  const yR = (d) => 16 + (sp.height - 44) * (1 - (d - RL) / (RH - RL));
  let fbuf = null;
  function drawSpec() {
    const W = sp.width, H = sp.height;
    sg.fillStyle = '#0f1c17'; sg.fillRect(0, 0, W, H);
    sg.font = `500 12px ${getComputedStyle(document.body).fontFamily}`; sg.textAlign = 'center'; sg.textBaseline = 'top';
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
      if (f > fMax()) continue;
      const px = fx(f); sg.strokeStyle = 'rgba(200,222,210,.12)'; sg.beginPath(); sg.moveTo(px, 10); sg.lineTo(px, H - 26); sg.stroke();
      sg.fillStyle = '#a9bab1'; sg.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), px, H - 20);
    }
    sg.textAlign = 'left'; sg.textBaseline = 'middle';
    for (let d = -100; d <= -20; d += 20) { const py = yDb(d); sg.strokeStyle = 'rgba(200,222,210,.08)'; sg.beginPath(); sg.moveTo(56, py); sg.lineTo(W - 14, py); sg.stroke(); sg.fillStyle = '#8fa399'; sg.fillText(d + ' dB', 6, py); }
    // spectrum: live while playing, averaged otherwise
    let db, bins, binHz;
    if (playing && nodes) { if (!fbuf || fbuf.length !== nodes.an.frequencyBinCount) fbuf = new Float32Array(nodes.an.frequencyBinCount); nodes.an.getFloatFrequencyData(fbuf); db = fbuf; bins = fbuf.length; binHz = ac.sampleRate / 2 / bins; }
    else if (staticSpec) { db = staticSpec.db; bins = db.length; binHz = rate / staticSpec.N; }
    if (db) {
      sg.beginPath(); sg.moveTo(56, H - 28);
      for (let px = 56; px < W - 14; px += 2) {
        const f0 = xf(px), f1 = xf(px + 2); let k0 = Math.max(1, Math.floor(f0 / binHz)), k1 = Math.max(k0, Math.ceil(f1 / binHz)), m = -200;
        for (let k = k0; k <= Math.min(bins - 1, k1); k++) m = Math.max(m, db[k]);
        sg.lineTo(px, Math.max(10, Math.min(H - 28, yDb(m))));
      }
      sg.lineTo(W - 14, H - 28); sg.closePath();
      const g = sg.createLinearGradient(0, 10, 0, H); g.addColorStop(0, 'rgba(255,226,138,.8)'); g.addColorStop(1, 'rgba(255,184,119,.15)');
      sg.fillStyle = g; sg.fill();
    }
    // step overlays
    if (P.step === 0 && nodes) {
      const n = 360, fr = new Float32Array(n), mag = new Float32Array(n), ph = new Float32Array(n);
      for (let i = 0; i < n; i++) fr[i] = xf(56 + (W - 70) * i / (n - 1));
      if (bypass) mag.fill(1); else nodes.filt.getFrequencyResponse(fr, mag, ph);
      sg.strokeStyle = 'rgba(200,222,210,.35)'; sg.setLineDash([4, 4]); sg.beginPath(); sg.moveTo(56, yR(0)); sg.lineTo(W - 14, yR(0)); sg.moveTo(56, yR(-3)); sg.lineTo(W - 14, yR(-3)); sg.stroke(); sg.setLineDash([]);
      sg.fillStyle = '#a9bab1'; sg.textAlign = 'right'; sg.fillText('0 dB', W - 16, yR(0) - 8); sg.fillText('−3 dB', W - 16, yR(-3) + 9);
      sg.strokeStyle = '#9ad8f2'; sg.lineWidth = 2.5; sg.beginPath();
      for (let i = 0; i < n; i++) { const d = 20 * Math.log10(mag[i] + 1e-9), px = 56 + (W - 70) * i / (n - 1), py = Math.max(8, Math.min(H - 28, yR(d))); if (i) sg.lineTo(px, py); else sg.moveTo(px, py); }
      sg.stroke(); sg.lineWidth = 1;
      const pc = fx(nodes.filt.frequency.value);
      sg.strokeStyle = '#7fdcc4'; sg.beginPath(); sg.moveTo(pc, 10); sg.lineTo(pc, H - 28); sg.stroke();
      sg.fillStyle = '#7fdcc4'; sg.textAlign = pc > W - 120 ? 'right' : 'left'; sg.fillText('fc = ' + fmtHz(nodes.filt.frequency.value), pc + (pc > W - 120 ? -6 : 6), 22);
    } else if (P.step === 1) {
      const ny = srNow() / 2;
      if (ny < fMax()) {
        const pn = fx(ny); sg.fillStyle = 'rgba(255,159,176,.1)'; sg.fillRect(pn, 10, W - 14 - pn, H - 38);
        sg.strokeStyle = '#ff9fb0'; sg.lineWidth = 2; sg.beginPath(); sg.moveTo(pn, 10); sg.lineTo(pn, H - 28); sg.stroke(); sg.lineWidth = 1;
        sg.fillStyle = '#ff9fb0'; sg.textAlign = pn > W - 160 ? 'right' : 'left'; sg.fillText(T('kvNyq') + ' ' + fmtHz(ny), pn + (pn > W - 160 ? -6 : 6), 22);
      }
    } else if (P.step === 2 && P.cmode === 'mp3') {
      const c = [3000, 4500, 7000, 11000, 16000, 19000, 20000][P.br];
      if (c < fMax()) { const pn = fx(c); sg.strokeStyle = '#ff9fb0'; sg.setLineDash([5, 4]); sg.beginPath(); sg.moveTo(pn, 10); sg.lineTo(pn, H - 28); sg.stroke(); sg.setLineDash([]); sg.fillStyle = '#ff9fb0'; sg.textAlign = 'right'; sg.fillText(T('kvCut') + ' ' + fmtHz(c), pn - 6, 22); }
    }
    sg.textAlign = 'left';
  }
  let tbuf = null;
  function drawWave() {
    const W = wv.width, H = wv.height, mid = H / 2, A = H * .42;
    wg.fillStyle = '#0f1c17'; wg.fillRect(0, 0, W, H);
    wg.strokeStyle = 'rgba(200,222,210,.18)'; wg.beginPath(); wg.moveTo(0, mid); wg.lineTo(W, mid); wg.stroke();
    if (!x) return;
    if (P.step === 0) {
      if (!(playing && nodes)) return;
      if (!tbuf) tbuf = new Float32Array(2048);
      nodes.an.getFloatTimeDomainData(tbuf);
      let s = 0; for (let i = 1; i < 1024; i++) if (tbuf[i - 1] < 0 && tbuf[i] >= 0) { s = i; break; }
      wg.strokeStyle = '#ffe28a'; wg.lineWidth = 2; wg.beginPath();
      for (let i = 0; i < 1024; i++) { const px = i / 1023 * W, py = mid - tbuf[s + i] * A * 1.6; if (i) wg.lineTo(px, py); else wg.moveTo(px, py); }
      wg.stroke(); wg.lineWidth = 1;
      return;
    }
    // steps 2-3: the original and processed buffers at the playhead
    const span = P.step === 1 ? Math.round(rate * Math.max(.003, Math.min(.012, 24 / srNow()))) : Math.round(rate * .02);
    let o = Math.floor(pos() * rate); if (o + span >= x.length) o = Math.max(0, x.length - span - 1);
    let pk = .05; for (let i = 0; i < span; i++) pk = Math.max(pk, Math.abs(x[o + i]));
    const sc = A / pk;
    if (P.step === 1 && P.bits <= 6) {
      const L = Math.pow(2, P.bits - 1); wg.strokeStyle = 'rgba(208,180,245,.14)'; wg.beginPath();
      for (let k = -L; k <= L; k++) { const py = mid - k / L * sc; if (py > 0 && py < H) { wg.moveTo(0, py); wg.lineTo(W, py); } }
      wg.stroke();
    }
    wg.strokeStyle = 'rgba(220,232,225,.55)'; wg.lineWidth = 1.5; wg.beginPath();
    for (let i = 0; i < span; i++) { const px = i / (span - 1) * W, py = mid - x[o + i] * sc; if (i) wg.lineTo(px, py); else wg.moveTo(px, py); }
    wg.stroke();
    if (cur) {
      wg.strokeStyle = '#ffe28a'; wg.lineWidth = 2; wg.beginPath();
      for (let i = 0; i < span; i++) { const px = i / (span - 1) * W, py = mid - cur[o + i] * sc; if (i) wg.lineTo(px, py); else wg.moveTo(px, py); }
      wg.stroke();
      if (P.step === 1 && srNow() < rate) {
        const stp = rate / srNow(); wg.fillStyle = '#ff9fb0';
        for (let j = Math.ceil(o / stp); j * stp < o + span; j++) { const i = Math.floor(j * stp) - o; if (i < 0) continue; wg.beginPath(); wg.arc(i / (span - 1) * W, mid - x[o + i] * sc, 3, 0, 2 * Math.PI); wg.fill(); }
      }
    }
    wg.lineWidth = 1;
  }
  function spectro(cv, ms) {
    const W = cv.width, H = cv.height, g = cv.getContext('2d'), im = g.createImageData(W, H);
    const fmax = Math.min(rate / 2, 16000), kmax = Math.floor(fmax / rate * NF), fmin = 40;
    let mx = 1e-9; for (const m of ms) for (let k = 0; k < kmax; k++) mx = Math.max(mx, m[k]);
    for (let x0 = 0; x0 < W; x0++) {
      const m = ms[Math.min(ms.length - 1, Math.floor(x0 / W * ms.length))];
      for (let y = 0; y < H; y++) {
        const fr = fmin * Math.pow(fmax / fmin, 1 - y / H), k = Math.min(kmax, Math.round(fr / rate * NF));
        const db = 20 * Math.log10(m[k] / mx + 1e-9), v = Math.max(0, Math.min(255, Math.round((db + 80) / 80 * 255)));
        const o = (y * W + x0) * 4; im.data[o] = CMAP[v * 3]; im.data[o + 1] = CMAP[v * 3 + 1]; im.data[o + 2] = CMAP[v * 3 + 2]; im.data[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
  }
  function loop() { drawSpec(); drawWave(); raf = requestAnimationFrame(loop); }

  // ---------- wiring
  const setR = (id, v) => { const r = $(id); r.value = v; r.dispatchEvent(new Event('input')); };
  const setSel = (id, v) => { const s = $(id); s.value = v; s.dispatchEvent(new Event('change')); };
  const setChk = (id, v) => { const c = $(id); c.checked = v; c.dispatchEvent(new Event('change')); };
  bindSteps(view, 'aSteps', (i) => {
    P.step = i;
    for (let k = 0; k < 3; k++) $('aS' + k).hidden = k !== i;
    $('aSgO').hidden = $('aSgP').hidden = i !== 2;
    $('aDrag').hidden = i !== 0; $('aSpecH').hidden = i !== 0;
    applyFilter(); process(true);
  });
  $('aSrc').onchange = (e) => { P.src = e.target.value; synth(P.src); };
  $('aPick').onclick = () => $('aFile').click();
  $('aFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) fromFile(f); };
  $('aPlay').onclick = () => setPlay(!playing);
  $('aBy').onclick = () => { bypass = !bypass; $('aBy').setAttribute('aria-pressed', String(bypass)); applyFilter(); staticSpec = avgSpec(bypass ? x : cur); if (playing) restart(); };
  $('aType').onchange = (e) => { P.type = e.target.value; $('aGW').hidden = P.type !== 'peaking'; applyFilter(); updStats(); };
  bindSlider(side, 'afc', v => fmtHz(fcOf(v)), v => { P.fc = fcOf(v); applyFilter(); updStats(); }, api.fill);
  bindSlider(side, 'aq', qOf, v => { P.q = qOf(v); applyFilter(); updStats(); }, api.fill);
  bindSlider(side, 'ag', v => (v > 0 ? '+' : '') + v + ' dB', v => { P.gain = v; applyFilter(); }, api.fill);
  bindSlider(side, 'alr', v => (v / 10).toFixed(1) + ' Hz', v => { P.lfoRate = v / 10; applyFilter(); }, api.fill);
  $('aLfo').onchange = (e) => { P.lfo = e.target.checked; $('aLfoW').hidden = !P.lfo; applyFilter(); };
  bindSlider(side, 'asr', v => (SRS[v] / 1000) + ' kHz', v => { P.sr = v; process(); }, api.fill);
  bindSlider(side, 'abits', v => v + ' bit', v => { P.bits = v; process(); }, api.fill);
  $('aAa').onchange = (e) => { P.aa = e.target.checked; process(); };
  $('aDi').onchange = (e) => { P.dither = e.target.checked; process(); };
  segButtons(side, '#aMode button', v => { P.cmode = v; $('aMp3').hidden = v !== 'mp3'; $('aTop').hidden = v !== 'top'; process(); });
  bindSlider(side, 'abr', v => BR[v] + ' kbps', v => { P.br = v; process(); }, api.fill);
  bindSlider(side, 'am', v => String(v), v => { P.mask = v; process(); }, api.fill);
  bindSlider(side, 'ak', kOf, v => { P.k = kOf(v); process(); }, api.fill);
  $('aGW').hidden = true;
  // drag on the spectrum: frequency left/right, Q or gain up/down
  let drag = null;
  sp.addEventListener('pointerdown', (e) => { if (P.step !== 0) return; drag = true; sp.setPointerCapture(e.pointerId); move(e); });
  sp.addEventListener('pointermove', (e) => { if (drag) move(e); });
  sp.addEventListener('pointerup', () => { drag = null; });
  function move(e) {
    const r = sp.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * sp.width, py = (e.clientY - r.top) / r.height * sp.height;
    setR('afc', vOf(Math.max(FMIN, Math.min(20000, xf(px)))));
    const d = RL + (1 - (py - 16) / (sp.height - 44)) * (RH - RL);
    if (P.type === 'peaking') setR('ag', Math.round(Math.max(-24, Math.min(24, d))));
    else setR('aq', vQ(Math.max(.1, Math.min(40, Math.pow(10, (d + 12) / 18)))));
  }
  // "try this" presets
  const TRY = {
    tel: () => { setSel('aSrc', 'voice'); setSel('aType', 'bandpass'); setR('afc', vOf(1000)); setR('aq', vQ(.6)); setChk('aLfo', false); },
    wah: () => { setSel('aSrc', 'tune'); setSel('aType', 'bandpass'); setR('afc', vOf(900)); setR('aq', vQ(8)); setChk('aLfo', true); setR('alr', 12); },
    wall: () => { setSel('aSrc', 'tune'); setSel('aType', 'lowpass'); setR('afc', vOf(300)); setR('aq', vQ(.9)); setChk('aLfo', false); },
    pick: () => { setSel('aSrc', 'noise'); setSel('aType', 'bandpass'); setR('afc', vOf(880)); setR('aq', vQ(30)); setChk('aLfo', false); },
    notch: () => { setSel('aSrc', 'sweep'); setSel('aType', 'notch'); setR('afc', vOf(1000)); setR('aq', vQ(4)); setChk('aLfo', false); },
    alias: () => { setSel('aSrc', 'sweep'); setR('asr', SRS.indexOf(8000)); setR('abits', 16); setChk('aAa', false); },
    aa: () => { setSel('aSrc', 'sweep'); setR('asr', SRS.indexOf(8000)); setR('abits', 16); setChk('aAa', true); },
    retro: () => { setSel('aSrc', 'tune'); setR('asr', SRS.indexOf(11025)); setR('abits', 8); setChk('aAa', false); setChk('aDi', false); },
    bits3: () => { setSel('aSrc', 'tune'); setR('asr', 0); setR('abits', 3); setChk('aDi', false); },
    k8: () => { setSel('aSrc', 'tune'); $('aMode').querySelector('[data-v=top]').click(); setR('ak', Math.round(Math.log(8) / Math.log(1025) * 1000)); },
    b32: () => { setSel('aSrc', 'tune'); $('aMode').querySelector('[data-v=mp3]').click(); setR('abr', 2); setR('am', 1); },
    mask: () => { setSel('aSrc', 'tune'); $('aMode').querySelector('[data-v=mp3]').click(); setR('abr', 4); setR('am', 3); },
  };
  side.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => { TRY[b.dataset.try](); process(true); if (!playing) setPlay(true); }; });
  synth('tune');
  ctx();
  loop();
  return {
    destroy() { cancelAnimationFrame(raf); clearTimeout(pend); stopNode(); if (ac) { ac.close(); ac = null; } },
    refresh() { setPlay(playing); },
  };
}
