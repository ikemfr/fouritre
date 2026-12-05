// Translations. Each entry: [ja, en, es, pt, zh]. Missing entries fall back to English.
export const LANGS = ['ja', 'en', 'es', 'pt', 'zh'];
export const HTML_LANG = { ja: 'ja', en: 'en', es: 'es', pt: 'pt', zh: 'zh-Hans' };
export const GUIDE = { ja: '/guide/', en: '/guide/en/', es: '/guide/es/', pt: '/guide/pt/', zh: '/guide/zh/' };
const D = {};
let cur = 'en';

export function add(dict) { Object.assign(D, dict); }
export function T(k, vars) {
  const e = D[k];
  let s = e ? (e[LANGS.indexOf(cur)] ?? e[1] ?? '') : k;
  if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
  return s;
}
export function lang() { return cur; }

export function pickLang() {
  const q = (location.search.match(/[?&]lang=([a-z]{2})/) || [])[1];
  if (LANGS.includes(q)) return q;
  try { const st = localStorage.getItem('fouritre-lang'); if (LANGS.includes(st)) return st; } catch (e) { /* storage blocked */ }
  for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).toLowerCase().slice(0, 2); if (LANGS.includes(c)) return c; }
  return 'en';
}

/** Apply translations to [data-i] (text), [data-i-aria], [data-i-title], [data-i-ph] inside root. */
export function apply(root = document) {
  root.querySelectorAll('[data-i]').forEach(el => { el.textContent = T(el.dataset.i); });
  root.querySelectorAll('[data-i-html]').forEach(el => { el.innerHTML = T(el.dataset.iHtml); });
  root.querySelectorAll('[data-i-aria]').forEach(el => { el.setAttribute('aria-label', T(el.dataset.iAria)); });
  root.querySelectorAll('[data-i-title]').forEach(el => { el.title = T(el.dataset.iTitle); });
  root.querySelectorAll('[data-i-ph]').forEach(el => { el.placeholder = T(el.dataset.iPh); });
}
export function setLang(l) { cur = l; document.documentElement.lang = HTML_LANG[l]; apply(); }

add({
  // header
  uiModeLbl: ['表示モード', 'Interface', 'Interfaz', 'Interface', '界面模式'],
  simple: ['かんたん', 'Simple', 'Sencillo', 'Simples', '简单'],
  detailed: ['くわしく', 'Detailed', 'Detallado', 'Detalhado', '详细'],
  simpleTip: ['よく使う操作だけを表示', 'Show only the essentials', 'Mostrar solo lo esencial', 'Mostrar só o essencial', '只显示常用操作'],
  detailedTip: ['すべての設定を表示', 'Show every setting', 'Mostrar todos los ajustes', 'Mostrar todas as opções', '显示全部设置'],
  undo: ['元に戻す', 'Undo', 'Deshacer', 'Desfazer', '撤销'],
  redo: ['やり直す', 'Redo', 'Rehacer', 'Refazer', '重做'],
  export: ['書き出し', 'Export', 'Exportar', 'Exportar', '导出'],
  guide: ['使い方', 'Guide', 'Guía', 'Guia', '使用指南'],
  about: ['このアプリについて', 'About', 'Acerca de', 'Sobre', '关于'],
  settings: ['設定パネル', 'Settings panel', 'Panel de ajustes', 'Painel de ajustes', '设置面板'],
  language: ['言語', 'Language', 'Idioma', 'Idioma', '语言'],
  // hero
  heroT: ['キャンバスに一筆書きしてみよう', 'Draw a single stroke on the canvas', 'Dibuja un solo trazo en el lienzo', 'Desenhe um único traço na tela', '在画布上一笔画出图形'],
  heroS: ['描いた線を、回る円がなぞり直します', 'Spinning circles will redraw your line', 'Unos círculos que giran volverán a dibujar tu línea', 'Círculos girando vão redesenhar sua linha', '旋转的圆会把你的线条重新画出来'],
  heroDemo: ['お手本を見る', 'Show me an example', 'Ver un ejemplo', 'Ver um exemplo', '看个示例'],
  heroMore: ['画像・動画・3Dも描けます', 'Images, videos and 3D models work too', 'También imágenes, vídeos y modelos 3D', 'Também imagens, vídeos e modelos 3D', '也可以用图片、视频和 3D 模型'],
  canvasLbl: ['描画キャンバス。ドラッグして線を描きます', 'Drawing canvas. Drag to draw a line', 'Lienzo de dibujo. Arrastra para dibujar', 'Tela de desenho. Arraste para desenhar', '绘图画布。拖动即可画线'],
  // modes
  whatDraw: ['何を描く？', 'What to draw?', '¿Qué dibujar?', 'O que desenhar?', '画什么？'],
  mDraw: ['手描き', 'Draw', 'Dibujar', 'Desenhar', '手绘'],
  mImage: ['画像', 'Image', 'Imagen', 'Imagem', '图片'],
  mText: ['文字', 'Text', 'Texto', 'Texto', '文字'],
  mPreset: ['お手本', 'Examples', 'Ejemplos', 'Exemplos', '示例'],
  mVideo: ['動画', 'Video', 'Vídeo', 'Vídeo', '视频'],
  m3d: ['3D', '3D', '3D', '3D', '3D'],
  hDraw: ['キャンバスをドラッグして描きます。指を離すと円がなぞり始めます。', 'Drag on the canvas. When you let go, the circles start tracing.', 'Arrastra sobre el lienzo. Al soltar, los círculos empiezan a trazar.', 'Arraste na tela. Ao soltar, os círculos começam a traçar.', '在画布上拖动。松开后，圆开始描绘。'],
  lStab: ['手ブレ補正', 'Stabilizer', 'Estabilizador', 'Estabilizador', '防抖'],
  hStab: ['大きいほど線がなめらかに（反応は少し遅れます）', 'Higher = smoother line, slightly delayed', 'Más alto = línea más suave, con algo de retraso', 'Maior = linha mais suave, com leve atraso', '越大线条越平滑（会稍有延迟）'],
  lSmooth: ['仕上げのなめらかさ', 'Smoothing', 'Suavizado', 'Suavização', '平滑'],
  hSmooth: ['描き終えた線の角を丸めます', 'Rounds off corners after you finish', 'Redondea las esquinas al terminar', 'Arredonda os cantos ao terminar', '画完后把棱角磨圆'],
  chooseImg: ['画像を選ぶ', 'Choose an image', 'Elegir imagen', 'Escolher imagem', '选择图片'],
  sampleFourier: ['フーリエの肖像で試す', 'Try the Fourier portrait', 'Probar con el retrato de Fourier', 'Testar com o retrato de Fourier', '用傅里叶肖像试试'],
  hImage: ['写真やイラストの輪郭を見つけて、円でなぞります。', 'Finds the outlines in a photo or drawing and traces them with circles.', 'Encuentra los contornos de una foto o dibujo y los traza con círculos.', 'Encontra os contornos de uma foto ou desenho e os traça com círculos.', '找出照片或插画的轮廓，再用圆描出来。'],
  localOnly: ['ファイルはこの端末の中だけで処理され、どこにも送信されません。', 'Files are processed on this device only and never uploaded.', 'Los archivos se procesan solo en este dispositivo y nunca se suben.', 'Os arquivos são processados só neste aparelho e nunca são enviados.', '文件只在本设备上处理，不会上传到任何地方。'],
  lThresh: ['輪郭の感度', 'Edge threshold', 'Umbral de bordes', 'Limiar de bordas', '边缘阈值'],
  hThresh: ['小さいほど細かい線まで拾います', 'Lower picks up finer lines', 'Más bajo capta líneas más finas', 'Menor capta linhas mais finas', '越小越能捕捉细线'],
  lContN: ['線の本数', 'Number of lines', 'Número de líneas', 'Número de linhas', '线条数量'],
  hContN: ['1にすると全体を一筆書きにします', '1 joins everything into a single stroke', '1 lo une todo en un solo trazo', '1 junta tudo em um só traço', '设为 1 时整体变成一笔画'],
  mono: ['単色', 'Single colour', 'Un color', 'Uma cor', '单色'],
  redetect: ['この設定で作り直す', 'Rebuild with these settings', 'Rehacer con estos ajustes', 'Refazer com estes ajustes', '用此设置重新生成'],
  lTxtIn: ['文字・絵文字', 'Text or emoji', 'Texto o emoji', 'Texto ou emoji', '文字或表情'],
  hText: ['輪郭をなぞります。改行もできます。', 'The outline is traced. Line breaks work.', 'Se traza el contorno. Admite saltos de línea.', 'O contorno é traçado. Aceita quebras de linha.', '描出轮廓，支持换行。'],
  convert: ['円で描く', 'Draw it', 'Dibujarlo', 'Desenhar', '开始描绘'],
  lFont: ['フォント', 'Font', 'Fuente', 'Fonte', '字体'],
  loadFont: ['フォント読込', 'Load font', 'Cargar fuente', 'Carregar fonte', '载入字体'],
  lTxtSz: ['文字の大きさ', 'Text size', 'Tamaño', 'Tamanho', '字号'],
  presetHint: ['タップするとすぐに描き始めます。', 'Tap one and it starts drawing right away.', 'Toca uno y empieza a dibujar al instante.', 'Toque em um e ele começa a desenhar na hora.', '点一下就开始描绘。'],
  random: ['おまかせ', 'Surprise me', 'Sorpréndeme', 'Surpreenda-me', '随机'],
  pStar: ['星', 'Star', 'Estrella', 'Estrela', '星星'],
  pHeart: ['ハート', 'Heart', 'Corazón', 'Coração', '爱心'],
  pInf: ['無限', 'Infinity', 'Infinito', 'Infinito', '无穷'],
  pPi: ['パイ', 'Pi', 'Pi', 'Pi', '圆周率'],
  pBut: ['蝶', 'Butterfly', 'Mariposa', 'Borboleta', '蝴蝶'],
  pWave: ['矩形波', 'Square wave', 'Onda cuadrada', 'Onda quadrada', '方波'],
  pCat: ['猫', 'Cat', 'Gato', 'Gato', '猫'],
  pSpi: ['渦巻', 'Spiral', 'Espiral', 'Espiral', '螺旋'],
  pDna: ['DNA', 'DNA', 'ADN', 'DNA', 'DNA'],
  pFour: ['フーリエ', 'Fourier', 'Fourier', 'Fourier', '傅里叶'],
  // circles card
  lCircles: ['円の数', 'Circles', 'Círculos', 'Círculos', '圆的数量'],
  hCircles: ['少ないと丸っこく、多いと元の形にそっくりになります', 'Few circles = rounded blob, many = faithful copy', 'Pocos círculos = forma redondeada; muchos = copia fiel', 'Poucos círculos = forma arredondada; muitos = cópia fiel', '圆少则圆润，圆多则与原形几乎一样'],
  fewer: ['円を減らす', 'Fewer circles', 'Menos círculos', 'Menos círculos', '减少圆'],
  more: ['円を増やす', 'More circles', 'Más círculos', 'Mais círculos', '增加圆'],
  reveal: ['1個から増やして見る', 'Grow from 1 circle', 'Crecer desde 1 círculo', 'Crescer a partir de 1 círculo', '从 1 个开始增加'],
  lDrawTime: ['描く時間（秒）', 'Drawing time (s)', 'Tiempo de dibujo (s)', 'Tempo de desenho (s)', '绘制时间（秒）'],
  lLineW: ['線の太さ', 'Line width', 'Grosor', 'Espessura', '线宽'],
  // effects
  ptFx: ['エフェクト', 'Effects', 'Efectos', 'Efeitos', '效果'],
  fxRain: ['虹色', 'Rainbow', 'Arcoíris', 'Arco-íris', '彩虹'],
  fxSpark: ['キラキラ', 'Sparkle', 'Destellos', 'Brilhos', '闪光'],
  fxMirror: ['鏡', 'Mirror', 'Espejo', 'Espelho', '镜像'],
  fxLoop: ['くり返す', 'Loop', 'Repetir', 'Repetir', '循环'],
  fxSync: ['同時に描く', 'In sync', 'A la vez', 'Juntos', '同步绘制'],
  fxCircles: ['円を表示', 'Show circles', 'Mostrar círculos', 'Mostrar círculos', '显示圆'],
  lMirAx: ['鏡の角度', 'Mirror angle', 'Ángulo del espejo', 'Ângulo do espelho', '镜面角度'],
  lMirPos: ['鏡の位置', 'Mirror position', 'Posición del espejo', 'Posição do espelho', '镜面位置'],
  showAxis: ['軸を表示', 'Show axis', 'Mostrar eje', 'Mostrar eixo', '显示轴'],
  // colors
  ptCol: ['色', 'Colours', 'Colores', 'Cores', '颜色'],
  cTrace: ['線', 'Line', 'Trazo', 'Traço', '线'],
  cCircle: ['円', 'Circles', 'Círculos', 'Círculos', '圆'],
  cBg: ['背景', 'Background', 'Fondo', 'Fundo', '背景'],
  cGrid: ['方眼', 'Grid', 'Rejilla', 'Grade', '网格'],
  bgGrid: ['方眼', 'Grid', 'Rejilla', 'Grade', '网格'],
  bgDot: ['ドット', 'Dots', 'Puntos', 'Pontos', '圆点'],
  bgNone: ['なし', 'None', 'Ninguno', 'Nenhum', '无'],
  lBgStyle: ['背景の模様', 'Background pattern', 'Patrón de fondo', 'Padrão de fundo', '背景图案'],
  lGridSp: ['模様の間隔', 'Pattern spacing', 'Espaciado', 'Espaçamento', '图案间距'],
  // edit
  ptEdit: ['編集', 'Edit', 'Editar', 'Editar', '编辑'],
  move: ['移動', 'Move', 'Mover', 'Mover', '移动'],
  copy: ['コピー', 'Copy', 'Copiar', 'Copiar', '复制'],
  paste: ['貼り付け', 'Paste', 'Pegar', 'Colar', '粘贴'],
  delOne: ['選んで消す', 'Tap to delete', 'Tocar para borrar', 'Tocar para apagar', '点选删除'],
  saveProj: ['作品を保存', 'Save project', 'Guardar proyecto', 'Salvar projeto', '保存作品'],
  openProj: ['作品を開く', 'Open project', 'Abrir proyecto', 'Abrir projeto', '打开作品'],
  clearAll: ['ぜんぶ消す', 'Clear all', 'Borrar todo', 'Limpar tudo', '全部清除'],
  tapShape: ['図形をタップ', 'Tap a shape', 'Toca una figura', 'Toque numa figura', '点击图形'],
  copied: ['コピーしました', 'Copied', 'Copiado', 'Copiado', '已复制'],
  deleted: ['消しました', 'Deleted', 'Borrado', 'Apagado', '已删除'],
  cleared: ['ぜんぶ消しました（元に戻せます）', 'Cleared (you can undo)', 'Borrado (puedes deshacer)', 'Limpo (dá para desfazer)', '已全部清除（可撤销）'],
  // dock
  play: ['再生', 'Play', 'Reproducir', 'Reproduzir', '播放'],
  pause: ['一時停止', 'Pause', 'Pausa', 'Pausar', '暂停'],
  restart: ['最初から', 'Restart', 'Reiniciar', 'Reiniciar', '重新开始'],
  learn: ['しくみ', 'How it works', 'Cómo funciona', 'Como funciona', '原理'],
  close: ['閉じる', 'Close', 'Cerrar', 'Fechar', '关闭'],
  stPts: ['点', 'pts', 'pts', 'pts', '点'],
  stLines: ['本の線', 'lines', 'líneas', 'linhas', '条线'],
  stCircles: ['個の円', 'circles', 'círculos', 'círculos', '个圆'],
  done1: ['完成！ 円 {n} 個で描きました', 'Done! Drawn with {n} circles', '¡Listo! Dibujado con {n} círculos', 'Pronto! Desenhado com {n} círculos', '完成！用了 {n} 个圆'],
  tipN: ['「円の数」を動かすと、形が変わる様子を見られます', 'Move the "Circles" slider to watch the shape change', 'Mueve el control «Círculos» para ver cómo cambia la forma', 'Mova o controle "Círculos" para ver a forma mudar', '拖动"圆的数量"，看看形状如何变化'],
  errImg: ['画像を読み込めませんでした', 'Could not read the image', 'No se pudo leer la imagen', 'Não foi possível ler a imagem', '无法读取图片'],
  errFile: ['ファイルを読み込めませんでした', 'Could not read the file', 'No se pudo leer el archivo', 'Não foi possível ler o arquivo', '无法读取文件'],
  noEdges: ['輪郭が見つかりませんでした。「輪郭の感度」を下げてみてください', 'No outlines found. Try a lower edge threshold', 'No se encontraron contornos. Prueba un umbral más bajo', 'Nenhum contorno encontrado. Tente um limiar menor', '未找到轮廓。请调低边缘阈值'],
  working: ['処理中…', 'Working…', 'Procesando…', 'Processando…', '处理中…'],
  // learn
  eduT1: ['エピサイクルって？', 'What are epicycles?', '¿Qué son los epiciclos?', 'O que são epiciclos?', '什么是本轮？'],
  eduP1: ['円の先に円をつなげて回すと、いちばん先の点がいろいろな形を描きます。フーリエは「<b>どんな形も、回る円の組み合わせで表せる</b>」ことを示しました。', 'Chain circles end to end and spin them: the last point draws a shape. Fourier showed that <b>any shape can be built from spinning circles</b>.', 'Encadena círculos y hazlos girar: el último punto dibuja una forma. Fourier mostró que <b>cualquier forma se puede construir con círculos que giran</b>.', 'Encadeie círculos e gire-os: o último ponto desenha uma forma. Fourier mostrou que <b>qualquer forma pode ser montada com círculos girando</b>.', '把圆一个接一个连起来旋转，最末端的点就会画出图形。傅里叶证明了<b>任何形状都能用旋转的圆组合出来</b>。'],
  eduT2: ['どうやって円を決めるの？', 'How are the circles chosen?', '¿Cómo se eligen los círculos?', 'Como os círculos são escolhidos?', '圆是怎么决定的？'],
  eduP2: ['線をN個の点にして、離散フーリエ変換（DFT）で周波数ごとの成分を求めます。', 'The line becomes N points, and the discrete Fourier transform (DFT) finds the part for each frequency.', 'La línea se convierte en N puntos y la transformada discreta de Fourier (DFT) calcula cada frecuencia.', 'A linha vira N pontos e a transformada discreta de Fourier (DFT) calcula cada frequência.', '把线变成 N 个点，用离散傅里叶变换（DFT）求出每个频率的分量。'],
  eduP3: ['ひとつの X[k] がひとつの円です。', 'Each X[k] is one circle:', 'Cada X[k] es un círculo:', 'Cada X[k] é um círculo:', '每个 X[k] 就是一个圆：'],
  ec1t: ['大きさ', 'Size', 'Tamaño', 'Tamanho', '大小'], ec1d: ['円の半径 |X[k]|', 'Radius |X[k]|', 'Radio |X[k]|', 'Raio |X[k]|', '半径 |X[k]|'],
  ec2t: ['速さ', 'Speed', 'Velocidad', 'Velocidade', '速度'], ec2d: ['1周の間に k 回まわる', 'Turns k times per lap', 'Da k vueltas por ciclo', 'Dá k voltas por ciclo', '每周转 k 圈'],
  ec3t: ['向き', 'Start angle', 'Ángulo inicial', 'Ângulo inicial', '起始角'], ec3d: ['スタートの角度', 'Phase of X[k]', 'Fase de X[k]', 'Fase de X[k]', 'X[k] 的相位'],
  ec4t: ['順番', 'Order', 'Orden', 'Ordem', '顺序'], ec4d: ['大きい円から順につなぐ', 'Largest circles first', 'Primero los más grandes', 'Maiores primeiro', '从大圆开始连接'],
  eduP4: ['大きい成分だけ残して小さい成分を捨てる──これは JPEG や MP3 の圧縮と同じ考え方です。「体験ラボ」で試せます。', 'Keep the big parts, drop the small ones — the same idea behind JPEG and MP3 compression. Try it in the Labs.', 'Quedarse con lo grande y descartar lo pequeño: la misma idea de la compresión JPEG y MP3. Pruébalo en los Laboratorios.', 'Manter o grande e descartar o pequeno: a mesma ideia da compressão JPEG e MP3. Experimente nos Laboratórios.', '保留大的分量、丢掉小的分量——这正是 JPEG 和 MP3 压缩的思路。可以在"体验实验室"里试试。'],
  // labs card
  labs: ['体験ラボ', 'Labs', 'Laboratorios', 'Laboratórios', '体验实验室'],
  labsHint: ['フーリエ変換が身近な技術でどう使われているか、さわって確かめよう', 'See how Fourier ideas power everyday tech — hands on', 'Descubre, tocando, cómo Fourier está en la tecnología cotidiana', 'Veja, na prática, como Fourier está na tecnologia do dia a dia', '亲手体验傅里叶变换在日常技术中的应用'],
  labJpeg: ['画像の圧縮（JPEG）', 'Image compression (JPEG)', 'Compresión de imagen (JPEG)', 'Compressão de imagem (JPEG)', '图像压缩（JPEG）'],
  labAudio: ['音の圧縮（MP3）', 'Audio compression (MP3)', 'Compresión de audio (MP3)', 'Compressão de áudio (MP3)', '声音压缩（MP3）'],
  labAna: ['周波数解析いろいろ', 'More frequency analysis', 'Más análisis de frecuencia', 'Mais análise de frequência', '更多频率分析'],
  bonus: ['おまけ', 'Bonus', 'Extra', 'Extra', '彩蛋'],
  // export dialog
  expTitle: ['書き出し', 'Export', 'Exportar', 'Exportar', '导出'],
  lExpName: ['ファイル名', 'File name', 'Nombre del archivo', 'Nome do arquivo', '文件名'],
  expImg: ['画像', 'Image', 'Imagen', 'Imagem', '图片'],
  expAnim: ['アニメーション', 'Animation', 'Animación', 'Animação', '动画'],
  expPng: ['PNG', 'PNG', 'PNG', 'PNG', 'PNG'],
  expPngT: ['PNG（背景透過）', 'PNG (transparent)', 'PNG (transparente)', 'PNG (transparente)', 'PNG（透明背景）'],
  expJpg: ['JPEG', 'JPEG', 'JPEG', 'JPEG', 'JPEG'],
  expWebm: ['動画（WebM）', 'Video (WebM)', 'Vídeo (WebM)', 'Vídeo (WebM)', '视频（WebM）'],
  expGif: ['GIFアニメ', 'Animated GIF', 'GIF animado', 'GIF animado', 'GIF 动画'],
  expProj: ['作品データ（JSON）', 'Project data (JSON)', 'Datos del proyecto (JSON)', 'Dados do projeto (JSON)', '作品数据（JSON）'],
  expNote: ['アニメーションは最初から描き直して録画します。', 'Animations are recorded from the start.', 'Las animaciones se graban desde el principio.', 'As animações são gravadas desde o início.', '动画会从头重新绘制并录制。'],
  recording: ['録画中', 'Recording', 'Grabando', 'Gravando', '录制中'],
  encoding: ['GIFを作成中… {p}%', 'Making GIF… {p}%', 'Creando GIF… {p}%', 'Criando GIF… {p}%', '正在生成 GIF… {p}%'],
  saved: ['保存しました', 'Saved', 'Guardado', 'Salvo', '已保存'],
  noRec: ['このブラウザは動画の録画に対応していません', 'This browser cannot record video', 'Este navegador no puede grabar vídeo', 'Este navegador não grava vídeo', '此浏览器不支持录制视频'],
  // about
  abtDesc: ['フーリエ変換 × エピサイクル描画ツール', 'Fourier transform epicycle drawing tool', 'Herramienta de dibujo con epiciclos de Fourier', 'Ferramenta de desenho com epiciclos de Fourier', '傅里叶变换 × 本轮绘图工具'],
  abtGuide: ['使い方ガイドを読む →', 'Read the guide →', 'Leer la guía →', 'Ler o guia →', '阅读使用指南 →'],
  credits: ['クレジット', 'Credits', 'Créditos', 'Créditos', '致谢'],
  creditsTxt: ['肖像画：ジョゼフ・フーリエ（L.-L. ボワイー画、パブリックドメイン）。フォント：Google Fonts（SIL OFL）。', 'Portrait: Joseph Fourier by L.-L. Boilly (public domain). Fonts: Google Fonts (SIL OFL).', 'Retrato: Joseph Fourier, por L.-L. Boilly (dominio público). Fuentes: Google Fonts (SIL OFL).', 'Retrato: Joseph Fourier, por L.-L. Boilly (domínio público). Fontes: Google Fonts (SIL OFL).', '肖像：约瑟夫·傅里叶（L.-L. 布瓦伊绘，公有领域）。字体：Google Fonts（SIL OFL）。'],
  inspired: ['着想：', 'Inspired by ', 'Inspirado en ', 'Inspirado em ', '灵感来源：'],
  shortcuts: ['ショートカット', 'Shortcuts', 'Atajos', 'Atalhos', '快捷键'],
  shortcutsTxt: ['Space 再生/一時停止 · R 最初から · ↑↓ 円の数 · Ctrl+Z/Y 元に戻す/やり直す', 'Space play/pause · R restart · ↑↓ circles · Ctrl+Z/Y undo/redo', 'Espacio reproducir/pausa · R reiniciar · ↑↓ círculos · Ctrl+Z/Y deshacer/rehacer', 'Espaço tocar/pausar · R reiniciar · ↑↓ círculos · Ctrl+Z/Y desfazer/refazer', '空格 播放/暂停 · R 重新开始 · ↑↓ 圆的数量 · Ctrl+Z/Y 撤销/重做'],
  invalid: ['このファイルは読み込めません', 'This file cannot be opened', 'No se puede abrir este archivo', 'Não é possível abrir este arquivo', '无法打开此文件'],
});

add({
  // video
  hVideo: ['動画の1コマずつの輪郭を、円の連鎖で描き直してパラパラ漫画にします。', 'Each frame of a video is outlined and redrawn by circles, like a flip book.', 'Cada fotograma del vídeo se contornea y lo redibujan los círculos, como un folioscopio.', 'Cada quadro do vídeo é contornado e redesenhado pelos círculos, como um flip book.', '把视频每一帧的轮廓用圆重新画出来，变成翻页动画。'],
  chooseVid: ['動画を選ぶ', 'Choose a video', 'Elegir vídeo', 'Escolher vídeo', '选择视频'],
  sampleVid: ['サンプル動画', 'Sample video', 'Vídeo de ejemplo', 'Vídeo de exemplo', '示例视频'],
  cancel: ['中止', 'Cancel', 'Cancelar', 'Cancelar', '取消'],
  vShowOrig: ['元の映像を薄く表示', 'Show source faintly', 'Mostrar original tenue', 'Mostrar original suave', '淡淡显示原视频'],
  lVfps: ['1秒あたりのコマ数', 'Frames per second', 'Fotogramas por segundo', 'Quadros por segundo', '每秒帧数'],
  lVsec: ['使う長さ（秒）', 'Length to use (s)', 'Duración a usar (s)', 'Duração usada (s)', '使用时长（秒）'],
  lVpts: ['1コマの点の数', 'Points per frame', 'Puntos por fotograma', 'Pontos por quadro', '每帧点数'],
  hVpts: ['多いほど細かく描けますが、処理に時間がかかります', 'More = finer detail, slower processing', 'Más = más detalle, más lento', 'Mais = mais detalhe, mais lento', '越多越精细，但处理更慢'],
  lVspd: ['再生速度', 'Playback speed', 'Velocidad', 'Velocidade', '播放速度'],
  vSeek: ['再生位置', 'Position', 'Posición', 'Posição', '播放位置'],
  vAnalyzing: ['コマを解析中 {i}/{n}', 'Analysing frame {i}/{n}', 'Analizando fotograma {i}/{n}', 'Analisando quadro {i}/{n}', '正在分析第 {i}/{n} 帧'],
  vReady: ['できました！ 円の数を変えながら再生してみよう', 'Ready! Try changing the circle count while it plays', '¡Listo! Cambia el número de círculos mientras se reproduce', 'Pronto! Mude o número de círculos enquanto toca', '完成！一边播放一边调整圆的数量吧'],
  vErr: ['この動画は読み込めませんでした（形式に未対応の可能性があります）', 'Could not read this video (the format may be unsupported)', 'No se pudo leer el vídeo (puede que el formato no sea compatible)', 'Não foi possível ler o vídeo (o formato pode não ser suportado)', '无法读取此视频（可能是格式不支持）'],
  stFrames: ['コマ', 'frames', 'fotogramas', 'quadros', '帧'],
  // 3D
  h3d: ['3Dモデルを輪切りにしてできた線を、x・y・z の3方向のフーリエ級数で描きます。円は3D空間の楕円になります。', 'A 3D model is sliced into a line, then drawn with Fourier series in x, y and z. The circles become ellipses in 3D space.', 'El modelo 3D se corta en una línea y se dibuja con series de Fourier en x, y, z. Los círculos se vuelven elipses en 3D.', 'O modelo 3D é fatiado em uma linha e desenhado com séries de Fourier em x, y e z. Os círculos viram elipses em 3D.', '把 3D 模型切片成一条线，再用 x、y、z 三个方向的傅里叶级数描绘。圆会变成 3D 空间中的椭圆。'],
  choose3d: ['3Dモデルを選ぶ（OBJ・STL・GLB）', 'Choose a 3D model (OBJ, STL, GLB)', 'Elegir modelo 3D (OBJ, STL, GLB)', 'Escolher modelo 3D (OBJ, STL, GLB)', '选择 3D 模型（OBJ、STL、GLB）'],
  s3Torus: ['ドーナツ', 'Donut', 'Dona', 'Rosquinha', '甜甜圈'],
  s3Knot: ['結び目', 'Knot', 'Nudo', 'Nó', '纽结'],
  s3Vase: ['花びん', 'Vase', 'Jarrón', 'Vaso', '花瓶'],
  s3Ico: ['多面体', 'Polyhedron', 'Poliedro', 'Poliedro', '多面体'],
  l3method: ['線の作り方', 'How to make the line', 'Cómo crear la línea', 'Como criar a linha', '生成线条的方式'],
  m3slice: ['輪切り（等高線）', 'Slices (contours)', 'Cortes (curvas de nivel)', 'Fatias (curvas de nível)', '切片（等高线）'],
  m3edge: ['とがった辺', 'Sharp edges', 'Aristas marcadas', 'Arestas vivas', '锐利的边'],
  h3method: ['丸い形は輪切り、角ばった形はとがった辺がおすすめ', 'Slices suit round shapes, sharp edges suit boxy ones', 'Cortes para formas redondas, aristas para formas angulosas', 'Fatias para formas redondas, arestas para formas angulosas', '圆润的形状适合切片，棱角分明的适合锐利的边'],
  l3slices: ['輪切りの枚数', 'Number of slices', 'Número de cortes', 'Número de fatias', '切片数量'],
  autoRot: ['自動で回す', 'Auto-rotate', 'Girar solo', 'Girar sozinho', '自动旋转'],
  showMesh: ['元のモデルを表示', 'Show model', 'Mostrar modelo', 'Mostrar modelo', '显示原模型'],
  h3drag: ['ドラッグで回転、ホイール・ピンチで拡大縮小、ダブルクリックで元に戻ります。', 'Drag to rotate, wheel or pinch to zoom, double-click to reset.', 'Arrastra para girar, rueda o pellizco para zoom, doble clic para restablecer.', 'Arraste para girar, roda ou pinça para zoom, clique duplo para redefinir.', '拖动旋转，滚轮或双指缩放，双击复位。'],
  m3Err: ['このモデルは読み込めませんでした', 'Could not read this model', 'No se pudo leer el modelo', 'Não foi possível ler o modelo', '无法读取此模型'],
  m3Draco: ['圧縮されたGLB（Draco等）には未対応です。OBJかSTLで書き出してください', 'Compressed GLB (e.g. Draco) is not supported. Please export as OBJ or STL', 'GLB comprimido (p. ej. Draco) no es compatible. Exporta como OBJ o STL', 'GLB comprimido (ex.: Draco) não é suportado. Exporte como OBJ ou STL', '不支持压缩的 GLB（如 Draco）。请导出为 OBJ 或 STL'],
  stTris: ['三角形', 'triangles', 'triángulos', 'triângulos', '个三角形'],
  stEll: ['個の楕円', 'ellipses', 'elipses', 'elipses', '个椭圆'],
});
