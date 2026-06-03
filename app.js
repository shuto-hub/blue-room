/* ==========================================================================
   「青い部屋 (THE BLUE ROOM)」コアゲームロジック (最終・臨床的本名名簿版)
   ========================================================================== */

// ==========================================
// 1. プログラマブル音響エンジン (Web Audio API)
// ==========================================
class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.heartbeatTimer = null;
    this.screechOsc = null;
    this.screechGain = null;
    this.toneOsc = null;
    this.toneGain = null;
    this.isInitialized = false;
  }

  initialize() {
    if (this.isInitialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.isInitialized = true;
      console.log("HorrorAudioEngine: Initialized successfully.");
    } catch (e) {
      console.error("Failed to initialize Web Audio API:", e);
    }
  }

  // 心拍音 (Heartbeat) - 全画面名簿スクロール時のみ使用
  startHeartbeat() {
    if (!this.isInitialized || this.heartbeatTimer) return;

    const playBeat = () => {
      this.playSingleBeat(60, 0.12);
      setTimeout(() => {
        this.playSingleBeat(50, 0.22);
      }, 140);
    };

    playBeat();
    this.heartbeatTimer = setInterval(playBeat, 600); // 緊張を高める高速ビート
  }

  playSingleBeat(frequency, duration) {
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + duration);

    gain.gain.setValueAtTime(0.55, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, this.ctx.currentTime);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  // クライマックス用の耳鳴り超高音ノイズ (SFX)
  startScreech() {
    if (!this.ctx) return;
    
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    this.screechGain.gain.linearRampToValueAtTime(0.38, this.ctx.currentTime + 3.0);

    this.screechOsc = this.ctx.createOscillator();
    this.screechOsc.type = 'sine';
    this.screechOsc.frequency.setValueAtTime(9500, this.ctx.currentTime);

    this.screechOsc.connect(this.screechGain);
    this.screechGain.connect(this.ctx.destination);
    
    this.screechOsc.start();
  }

  stopScreech() {
    if (this.screechOsc) {
      try { this.screechOsc.stop(); } catch(e) {}
      this.screechOsc = null;
    }
    if (this.screechGain) {
      this.screechGain.disconnect();
      this.screechGain = null;
    }
  }

  // グリッチクラッシュ音 (SFX)
  playGlitchCrash() {
    if (!this.ctx) return;
    
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.Q.setValueAtTime(2.0, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.2);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noiseNode.start();
  }

  // 1000Hzの無機質な基準警告音「ピーーーーー」音の再生
  startEmergencyTone() {
    if (!this.ctx) return;
    
    this.stopEmergencyTone(); // 重複再生防止
    
    this.toneGain = this.ctx.createGain();
    this.toneGain.gain.setValueAtTime(0.08, this.ctx.currentTime); // 耳障りだが爆音すぎない音量

    this.toneOsc = this.ctx.createOscillator();
    this.toneOsc.type = 'sine';
    this.toneOsc.frequency.setValueAtTime(1000, this.ctx.currentTime); // 1kHzのテストトーン警告音

    this.toneOsc.connect(this.toneGain);
    this.toneGain.connect(this.ctx.destination);
    
    this.toneOsc.start();
  }

  stopEmergencyTone() {
    if (this.toneOsc) {
      try { this.toneOsc.stop(); } catch(e) {}
      this.toneOsc = null;
    }
    if (this.toneGain) {
      this.toneGain.disconnect();
      this.toneGain = null;
    }
  }

  stopAll() {
    this.stopHeartbeat();
    this.stopScreech();
    this.stopEmergencyTone();
  }
}

// ==========================================
// 2. 音声合成エンジン (Web Speech API)
// ==========================================
class HorrorSpeechEngine {
  constructor() {
    this.synth = window.speechSynthesis;
    this.defaultVoice = null;
  }

  initialize() {
    if (!this.synth) return;
    
    const loadVoices = () => {
      const voices = this.synth.getVoices();
      this.defaultVoice = voices.find(v => v.lang.startsWith('ja')) || voices[0];
    };
    
    loadVoices();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = loadVoices;
    }
  }

  speak(text, options = {}) {
    if (!this.synth) return;
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = this.defaultVoice;
    
    utterance.pitch = options.pitch !== undefined ? options.pitch : 2.0;
    utterance.rate = options.rate !== undefined ? options.rate : 0.85;
    utterance.volume = options.volume !== undefined ? options.volume : 0.8;

    this.synth.speak(utterance);
  }

  speakGibberish(prefixText = "") {
    const gibberishPhrases = [
      "ぢづがゔぜざぢづがゔぜざぢづがゔぜざぢづ",
      "ばびぶべぼぱぴぷぺぽばびぶべぼぱぴぷぺぽ",
      "ぎぐげごぎぐげごぎぐげごぎぐげごぎぐげご"
    ];
    const gibText = gibberishPhrases[Math.floor(Math.random() * gibberishPhrases.length)];
    const text = prefixText + gibText + "ですか？";
    
    this.speak(text, {
      pitch: 2.0,
      rate: 4.8,
      volume: 0.7
    });
  }

  cancel() {
    if (this.synth) this.synth.cancel();
  }
}

// ==========================================
// 3. ゲームのメイン管理クラス
// ==========================================
class BlueRoomGame {
  constructor() {
    this.audio = new HorrorAudioEngine();
    this.speech = new HorrorSpeechEngine();
    this.playerRealName = "田中 義和";
    this.playerHandle = "yoshi0902";
    this.currentPopupState = 0;
    this.state3PopupCount = 0;
    this.state3Interval = null;
    this.pipWindow = null;
    this.climaxStarted = false;
    this.tempSuppressEscapeBlocker = false;
    this.summonTimeout = null;
    
    // 要素参照
    this.bootScreen = document.getElementById('boot-screen');
    this.setupScreen = document.getElementById('setup-screen');
    this.appView = document.getElementById('app-view');
    this.xView = document.getElementById('x-view');
    this.wikiView = document.getElementById('wiki-view');
    this.climaxOverlay = document.getElementById('horror-climax-overlay');
    this.mainRegistry = document.getElementById('main-registry-container');
    this.shutdownScreen = document.getElementById('shutdown-screen');
    this.crtDot = document.getElementById('crt-off-dot');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.escapeBlocker = document.getElementById('escape-blocker-overlay');
    this.btnInitialize = document.getElementById('btn-initialize');
    
    this.initEvents();
  }

  initEvents() {
    // 1. システム起動 (Web Audio/Speechの解放トリガー)
    this.btnInitialize.addEventListener('click', () => {
      this.audio.initialize();
      this.speech.initialize();
      
      this.bootScreen.classList.remove('active');
      this.setupScreen.classList.add('active');
    });

    // 2. ゲーム開始 (本名とアカウントの確立)
    document.getElementById('btn-start-game').addEventListener('click', () => {
      const realnameInput = document.getElementById('player-realname').value.trim();
      const usernameInput = document.getElementById('player-username').value.trim();
      
      this.playerRealName = realnameInput ? realnameInput : "田中 義和";
      this.playerHandle = usernameInput ? usernameInput.replace(/^@/, '') : "yoshi0902";
      
      document.getElementById('current-user-handle').innerText = `@${this.playerHandle}`;
      
      this.setupScreen.classList.remove('active');
      this.appView.classList.add('active');
      this.xView.classList.add('active');
      
      this.loadTimeline();
    });

    // 3. トレンド/Wikiバナー広告クリック (Document PiP起動)
    document.getElementById('horror-ad-trigger').addEventListener('click', () => {
      this.startPiPPopupSequence();
    });

    // 4. リトライ
    const btnRetry = document.getElementById('btn-retry');
    if (btnRetry) {
      btnRetry.addEventListener('click', () => {
        this.resetGame();
      });
    }
  }

  // ==========================================
  // X（Chirper）のタイムライン構築
  // ==========================================
  loadTimeline() {
    const feed = document.getElementById('x-feed');
    feed.innerHTML = '';

    const mundanePosts = [
      {
        avatar: "assets/ramen_avatar.png",
        name: "ラーメン次郎",
        handle: "ramen_junkie",
        time: "30分",
        text: "今日の昼飯は家系ラーメン！チャーシュー＆味玉追加、にんにくマシマシで大満足 🍜 これから仕事に戻るのだりぃ〜。"
      },
      {
        avatar: "assets/cat_avatar.png",
        name: "ねこすき",
        handle: "kitty_love",
        time: "1時間",
        text: "うちのコタロウがキャットタワーの天辺から滑り落ちそうになった奇跡の瞬間が撮れました 🐾 本当にドジで可愛い。"
      },
      {
        avatar: "assets/programmer_avatar.png",
        name: "エンジニアの日常",
        handle: "programmer_life",
        time: "2時間",
        text: "本日のバグ修正: 3時間の調査の結果、原因はタイポ1文字だった。プログラミング of こういうとこ、本当に精神にくる。"
      },
      {
        avatar: "assets/ramen_avatar.png",
        name: "ラーメン次郎",
        handle: "ramen_junkie",
        time: "3時間",
        text: "ラーメン食った後の黒ウーロン茶はノーカウントにする魔法の飲み物。これ豆知識な。"
      },
      {
        avatar: "assets/cat_avatar.png",
        name: "ねこすき",
        handle: "kitty_love",
        time: "4時間",
        text: "晴れてたからお布団干した！お日様の匂いがするお布団で寝るのが今日の楽しみ ☀️"
      },
      {
        avatar: "assets/programmer_avatar.png",
        name: "エンジニアの日常",
        handle: "programmer_life",
        time: "5時間",
        text: "「最新のAIがあなたの仕事を奪います」系のニュース、毎回見るけどAIに仕様書読ませて正しくコード吐かせるのすら人間が苦労してるから、あと10年は安泰だと思いたい。"
      },
      {
        avatar: "assets/cat_avatar.png",
        name: "ねこすき",
        handle: "kitty_love",
        time: "6時間",
        text: "ダンボール箱を置いておくと、どんなに小さくても中に入ろうとする猫の習性ホントすき。"
      },
      {
        avatar: "assets/ramen_avatar.png",
        name: "ラーメン次郎",
        handle: "ramen_junkie",
        time: "7時間",
        text: "来週の健康診断が怖い。今週はラーメン週3に抑えるか……いや無理だな、健康診断の前に喰うラーメンが一番美味い。"
      },
      {
        avatar: "assets/programmer_avatar.png",
        name: "エンジニアの日常",
        handle: "programmer_life",
        time: "8時間",
        text: "ダークモード以外のエディタ使ってる人見ると、眩しくないのかなっていつも不思議に思う。白背景は目が死ぬ。"
      },
      {
        avatar: "assets/ramen_avatar.png",
        name: "ラーメン次郎",
        handle: "ramen_junkie",
        time: "9時間",
        text: "深夜にタイムラインに飯テロ画像を流す仕事に従事しています。"
      },
      {
        avatar: "assets/cat_avatar.png",
        name: "ねこすき",
        handle: "kitty_love",
        time: "10時間",
        text: "おもちゃを投げると犬みたいに咥えて持って帰ってくる不思議な猫なんです、うちのコ。"
      },
      {
        avatar: "assets/programmer_avatar.png",
        name: "エンジニアの日常",
        handle: "programmer_life",
        time: "11時間",
        text: "「動いているコードには触るな」── 古代から伝わるエンジニアの鉄則。"
      }
    ];

    const viralPost = {
      avatar: "",
      name: "ネット怪異探索班",
      handle: "urban_explorer_x",
      time: "12時間",
      text: "例の『プリスタ攻略Wiki』に一個だけ真っ青で文字化けした奇妙なバナー広告が出る噂、マジらしい。クリックしたらブラウザが奇妙な挙動をするらしい。デマか検証してみる。",
      linkPreview: {
        domain: "wiki.gamepedia.jp",
        title: "【プリスタ】最新リセマラ当たりキャラランキング！最強SSランクTier表",
        desc: "美少女アクションRPG『プリンセスクラッシュ・スターズ（プリスタ）』の最新リセマラ当たりキャラランキングです！効率的なリセマラのやり方や最強キャラ...",
        image: ""
      }
    };

    mundanePosts.forEach(post => {
      feed.appendChild(this.createPostElement(post));
    });

    const timelineContainer = document.querySelector('.x-timeline');
    let viralLoaded = false;

    timelineContainer.addEventListener('scroll', () => {
      const currentScroll = timelineContainer.scrollTop;
      const maxScroll = timelineContainer.scrollHeight - timelineContainer.clientHeight;
      
      if (currentScroll > maxScroll * 0.35 && !viralLoaded) {
        viralLoaded = true;
        
        const divider = document.createElement('div');
        divider.className = 'x-post';
        divider.style.justifyContent = 'center';
        divider.style.color = 'var(--text-muted)';
        divider.style.fontSize = '0.85rem';
        divider.innerText = "── 新しいポストを読み込み中 ──";
        feed.appendChild(divider);

        setTimeout(() => {
          divider.remove();
          const pEl = this.createPostElement(viralPost);
          feed.appendChild(pEl);
          
          document.getElementById('horror-trend').style.cursor = 'pointer';
          document.getElementById('horror-trend').addEventListener('click', () => {
            this.transitionToWiki();
          });
        }, 800);
      }
    });
  }

  createPostElement(data) {
    const post = document.createElement('div');
    post.className = 'x-post';

    let avatarHtml = `<div class="avatar-placeholder small" style="${data.avatar ? `background-image: url('${data.avatar}')` : 'background-color: #2f3336;'}"></div>`;
    if (!data.avatar && data.handle === "urban_explorer_x") {
      avatarHtml = `<div class="avatar-placeholder small" style="background-color: #001133; border: 1px solid var(--blue-glow); display:flex; align-items:center; justify-content:center; font-size:0.8rem;">👁️</div>`;
    }

    let linkPreviewHtml = '';
    if (data.linkPreview) {
      linkPreviewHtml = `
        <a href="#" class="post-link-preview" id="btn-to-wiki">
          <div class="preview-img" style="position: relative;">
            <div class="preview-game-overlay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%); display: flex; justify-content: center; align-items: center; color: #fff; font-weight: bold; font-size: 1.2rem; text-shadow: 0 2px 4px rgba(0,0,0,0.15); font-family: sans-serif;">プリンセスクラッシュ★</div>
          </div>
          <div class="preview-meta">
            <div class="preview-domain">${data.linkPreview.domain}</div>
            <div class="preview-title">${data.linkPreview.title}</div>
            <div class="preview-description">${data.linkPreview.desc}</div>
          </div>
        </a>
      `;
    }

    post.innerHTML = `
      ${avatarHtml}
      <div class="post-content">
        <div class="post-header">
          <span class="user-name">${data.name}</span>
          <span class="user-handle">@${data.handle}</span>
          <span class="user-time">· ${data.time}</span>
        </div>
        <div class="post-text">${data.text}</div>
        ${linkPreviewHtml}
        <div class="post-actions">
          <span>💬 ${Math.floor(Math.random() * 20 + 2)}</span>
          <span>🔁 ${Math.floor(Math.random() * 50 + 10)}</span>
          <span>❤️ ${Math.floor(Math.random() * 150 + 30)}</span>
          <span>📊 ${Math.floor(Math.random() * 5000 + 1000)}</span>
        </div>
      </div>
    `;

    if (data.linkPreview) {
      const link = post.querySelector('#btn-to-wiki');
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.transitionToWiki();
      });
    }

    return post;
  }

  transitionToWiki() {
    this.xView.classList.remove('active');
    this.wikiView.classList.add('active');
  }

  // ==========================================
  // 【フェーズ 1】ポップアップ自体をリアルPiPウィンドウに！ (極限シンプル版)
  // ==========================================
  async startPiPPopupSequence() {
    this.climaxStarted = false;

    if ('documentPictureInPicture' in window) {
      try {
        this.pipWindow = await documentPictureInPicture.requestWindow({
          width: 420,
          height: 270,
        });

        // スタイルシートをPiPにコピー
        [...document.styleSheets].forEach((styleSheet) => {
          try {
            const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join('');
            const style = document.createElement('style');
            style.textContent = cssRules;
            this.pipWindow.document.head.appendChild(style);
          } catch (e) {
            if (styleSheet.href) {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              link.href = styleSheet.href;
              this.pipWindow.document.head.appendChild(link);
            }
          }
        });

        const doc = this.pipWindow.document;

        // PiPドキュメントのCSSリセットおよびシンプル化
        doc.body.className = 'pip-body pip-crt crt-scanlines';
        doc.body.style.margin = '0';
        doc.body.style.padding = '0';
        doc.body.style.backgroundColor = '#0000ff';
        doc.body.style.display = 'flex';
        doc.body.style.justifyContent = 'center';
        doc.body.style.alignItems = 'center';
        doc.body.style.cursor = 'pointer';

        let text = "あなたは　　　　　　　ですか？";
        if (this.currentPopupState === 2) {
          text = "あなたはなぜ　　　　　ですか？";
        }

        this.renderPopupInPiP(text);

        if (this.currentPopupState > 0) {
          this.movePiPToRandomPosition();
        }

        this.pipWindow.addEventListener('pagehide', () => {
          this.handlePipNativeClose();
        });

      } catch (e) {
        console.error("Failed to open PiP Popup window:", e);
        this.fallbackPiPPopupSequence();
      }
    } else {
      this.fallbackPiPPopupSequence();
    }
  }

  movePiPToRandomPosition() {
    if (!this.pipWindow) return;
    try {
      const screenWidth = window.screen.availWidth || 1920;
      const screenHeight = window.screen.availHeight || 1080;
      const pipWidth = 420;
      const pipHeight = 270;
      
      const newX = Math.floor(Math.random() * (screenWidth - pipWidth));
      const newY = Math.floor(Math.random() * (screenHeight - pipHeight));
      
      this.pipWindow.moveTo(newX, newY);
    } catch (e) {
      console.warn("PiP window move failed:", e);
    }
  }

  createSimulatedPopup(text) {
    const container = document.getElementById('simulated-popups-container');
    if (!container) return;

    const popup = document.createElement('div');
    popup.className = 'win98-popup shaking';
    
    const width = 350 + Math.random() * 80;
    const height = 180 + Math.random() * 60;
    const x = Math.random() * (window.innerWidth - width);
    const y = Math.random() * (window.innerHeight - height);

    popup.style.position = 'absolute';
    popup.style.width = `${width}px`;
    popup.style.height = `${height}px`;
    popup.style.left = `${x}px`;
    popup.style.top = `${y}px`;
    popup.style.zIndex = `${1000 + this.state3PopupCount}`;
    popup.style.border = 'none';
    popup.style.boxShadow = 'none';

    popup.innerHTML = `
      <div style="width: 100%; height: 100%; background-color: #0000ff; border: 3px solid #ffffff; box-sizing: border-box; display: flex; justify-content: center; align-items: center; overflow: hidden; position: relative;">
        <!-- 偽の閉じるボタン（シンプルなX） -->
        <span style="position: absolute; top: 8px; right: 12px; color: #ffffff; font-size: 1.3rem; font-weight: bold; font-family: monospace; user-select: none;">✕</span>
        <!-- 本文 -->
        <div style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; text-align: center; padding: 20px; box-sizing: border-box;">
          <div class="popup-main-text" style="font-family: 'Shippori Mincho B1', 'MS Mincho', 'ＭＳ 明朝', serif; font-size: 1.25rem; color: #ffffff; letter-spacing: 1px; line-height: 1.4; font-weight: 500;">${text}</div>
        </div>
      </div>
    `;

    container.appendChild(popup);
  }

  renderPopupInPiP(text) {
    if (!this.pipWindow) return;
    
    const doc = this.pipWindow.document;
    doc.body.innerHTML = `
      <div class="pip-window-container" style="width: 100vw; height: 100vh; background-color: #0000ff; box-sizing: border-box; display: flex; justify-content: center; align-items: center; overflow: hidden; position: relative;">
        <!-- 偽の閉じるボタン（枠やタイトルバーはなく、右上の隅にぽつんと配置されたシンプルな X） -->
        <button id="pip-fake-close" style="position: absolute; top: 10px; right: 15px; background: transparent; color: #ffffff; border: none; font-size: 1.8rem; font-weight: bold; cursor: pointer; outline: none; z-index: 1000; padding: 5px; font-family: monospace; transition: color 0.1s;">✕</button>
        
        <!-- ウィンドウ本文（真っ青な背景に白文字だけ） -->
        <div id="pip-body-content" style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; text-align: center; padding: 20px; box-sizing: border-box;">
          <div class="popup-main-text" id="pip-main-text" style="color: #ffffff; font-size: 1.6rem; font-weight: 500; font-family: 'Shippori Mincho B1', 'MS Mincho', 'ＭＳ 明朝', 'Sawarabi Mincho', serif; letter-spacing: 2px; word-break: break-all; white-space: pre-wrap; text-shadow: 0 0 8px rgba(255,255,255,0.7);">${text}</div>
        </div>
      </div>
    `;

    if (this.currentPopupState === 0 || this.currentPopupState === 1) {
      this.speech.speakGibberish("あなたは");
    } else if (this.currentPopupState === 2) {
      this.speech.speakGibberish("あなたはなぜ");
    }

    // 偽の閉じるボタンのみにフェーズ進行イベントをバインド
    const closeBtn = doc.getElementById('pip-fake-close');
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.advancePiPPopup();
    });

    closeBtn.addEventListener('mouseenter', () => {
      closeBtn.style.backgroundColor = '#ff0000';
      closeBtn.style.borderColor = '#ffaaaa';
    });
    closeBtn.addEventListener('mouseleave', () => {
      closeBtn.style.backgroundColor = '#0000ff';
      closeBtn.style.borderColor = '#00d2ff';
    });
  }

  advancePiPPopup() {
    if (!this.pipWindow) return;

    this.currentPopupState++;

    if (this.currentPopupState === 1 || this.currentPopupState === 2) {
      // 偽閉じるボタンをクリックした時、一度PiPを完全に閉じる（あたかも本当に閉じたかのように見せる）
      this.tempSuppressEscapeBlocker = true;
      this.pipWindow.close();
      this.pipWindow = null;

      // 3秒間の静寂・安堵ののち、次のステートとしてPiPを再召喚する
      this.summonTimeout = setTimeout(() => {
        this.summonTimeout = null;
        this.startPiPPopupSequence();
      }, 3000);
    } else if (this.currentPopupState === 3) {
      // State 2からState 3への移行：PiPを完全に閉じ、3秒後にメイン画面で模擬ポップアップループを展開！
      this.tempSuppressEscapeBlocker = true;
      this.pipWindow.close();
      this.pipWindow = null;

      this.summonTimeout = setTimeout(() => {
        this.summonTimeout = null;
        this.startSimulatedExplosionLoop();
      }, 3000);
    }
  }

  startSimulatedExplosionLoop() {
    this.state3PopupCount = 0;
    
    // コンテナを初期化して表示
    const container = document.getElementById('simulated-popups-container');
    if (container) {
      container.innerHTML = '';
      container.style.display = 'block';
    }

    const stutterSteps = [
      { text: "あ……", speech: "あ" },
      { text: "あ、あなた……", speech: "あ、あなた" },
      { text: "あなたはな……", speech: "あなたはな" },
      { text: "あなたはなぜここに来た……", speech: "あなたはなぜここに来た" },
      { text: "あなたはなぜここに来たのですか？", speech: "あなたはなぜここに来たのですか？" }
    ];

    let currentStep = 0;

    this.state3Interval = setInterval(() => {
      if (this.state3PopupCount > 35) {
        clearInterval(this.state3Interval);
        this.state3Interval = null;

        // 最後に巨大かつ禍々しいポップアップをドンと中央に配置
        this.createFinalSimulatedPopup("あなたはなぜここに来たのですか？");

        this.speech.speak("あなたはなぜここに来たのですか？", {
          pitch: 2.0,
          rate: 0.7,
          volume: 1.0
        });

        this.audio.playGlitchCrash();

        setTimeout(() => {
          if (container) {
            container.innerHTML = '';
            container.style.display = 'none';
          }
          document.body.style.backgroundColor = '';
          this.climaxStarted = true;
          this.startFullscreenClimaxRegistry();
        }, 2800);

        return;
      }

      if (this.state3PopupCount % 7 === 0 && currentStep < stutterSteps.length - 1) {
        currentStep++;
      }

      const activeStep = stutterSteps[currentStep];

      // 模擬ポップアップを次々とメイン画面のランダム座標に生成！
      this.createSimulatedPopup(activeStep.text);

      // メイン画面（Wiki全体）を不気味に明滅させる
      document.body.style.backgroundColor = 
        this.state3PopupCount % 2 === 0 ? '#0000ff' : '#000411';

      this.speech.speak(activeStep.speech, {
        pitch: 2.0,
        rate: 1.2 + (this.state3PopupCount * 0.05),
        volume: 0.8
      });

      this.audio.playSingleBeat(70 - (this.state3PopupCount * 1.2), 0.1);

      this.state3PopupCount++;
    }, 120);
  }

  createFinalSimulatedPopup(text) {
    const container = document.getElementById('simulated-popups-container');
    if (!container) return;

    const popup = document.createElement('div');
    popup.className = 'win98-popup shaking-heavy';
    
    const width = 600;
    const height = 300;
    const x = (window.innerWidth - width) / 2;
    const y = (window.innerHeight - height) / 2;

    popup.style.position = 'absolute';
    popup.style.width = `${width}px`;
    popup.style.height = `${height}px`;
    popup.style.left = `${x}px`;
    popup.style.top = `${y}px`;
    popup.style.zIndex = '9999';
    popup.style.border = 'none';
    popup.style.boxShadow = 'none';

    popup.innerHTML = `
      <div style="width: 100%; height: 100%; background-color: #000411; border: 4px solid #ff0055; box-sizing: border-box; display: flex; justify-content: center; align-items: center; overflow: hidden; position: relative;">
        <!-- 偽の閉じるボタン（シンプルなX） -->
        <span style="position: absolute; top: 12px; right: 16px; color: #ff0055; font-size: 1.8rem; font-weight: bold; font-family: monospace; user-select: none;">✕</span>
        <!-- 本文 -->
        <div style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; text-align: center; padding: 30px; box-sizing: border-box;">
          <div class="popup-main-text" style="font-family: 'Shippori Mincho B1', 'MS Mincho', 'ＭＳ 明朝', serif; font-size: 2.2rem; color: #ff0055; letter-spacing: 2px; line-height: 1.5; font-weight: 700; text-shadow: 0 0 12px rgba(255, 0, 85, 0.6);">${text}</div>
        </div>
      </div>
    `;

    container.appendChild(popup);
  }

  handlePipNativeClose() {
    this.pipWindow = null;
    if (this.state3Interval) clearInterval(this.state3Interval);

    if (this.tempSuppressEscapeBlocker) {
      this.tempSuppressEscapeBlocker = false;
      return;
    }

    if (this.climaxStarted) {
      this.startFullscreenClimaxRegistry();
    } else {
      this.escapeBlocker.classList.add('active');
      this.speech.speak("にげることはできません", { pitch: 2.0, rate: 0.8 });

      const reLaunch = () => {
        this.escapeBlocker.classList.remove('active');
        this.startPiPPopupSequence();
      };
      
      this.escapeBlocker.addEventListener('click', reLaunch, { once: true });
    }
  }

  // ==========================================
  // 【フェーズ 2】全画面での犠牲者名簿スクロール (メイン画面)
  // 真っ青な背景、CRTエフェクトなし、本名とアカウントの淡々としたスクロール
  // ==========================================
  startFullscreenClimaxRegistry() {
    // 1. CRT走査線エフェクトを全身から完全に削除（無機質な恐怖のため）
    document.body.classList.remove('crt-scanlines');

    this.appView.classList.remove('active');
    this.climaxOverlay.classList.add('active');
    this.mainRegistry.style.display = 'block';

    // 臨床的な静けさを演出するため他の音は全て止め、代わりに耳障りで無機質な「ピーーーー」警告音を鳴らし続ける
    this.audio.stopAll();
    this.audio.startEmergencyTone();

    const scrollWrapper = document.getElementById('main-registry-scroll');
    scrollWrapper.innerHTML = '';

    // 5列びっしり画面を埋め尽くすために、大量の偽名とリアルなアカウントIDをproceduralに生成
    const lastNames = ["佐藤", "鈴木", "高橋", "田中", "渡辺", "伊藤", "山本", "中村", "小林", "加藤", "吉田", "山田", "佐々木", "山口", "松本", "井上", "木村", "林", "斎藤", "清水", "山崎", "森", "池田", "橋本", "阿部", "石川", "山下", "中島", "石井", "小川", "前田", "岡田", "長谷川", "近藤", "後藤", "坂本", "藤田", "村上", "太田", "清水", "新井", "小島", "原", "和田", "中川", "宮崎", "藤井", "西村", "金子"];
    const firstNames = ["健二", "美咲", "一樹", "恵子", "翔太", "結衣", "大介", "彩", "拓海", "健一", "優", "理恵", "達也", "義和", "達雄", "太郎", "花子", "陽子", "直樹", "真由美", "隆", "洋子", "和也", "千尋", "浩", "裕子", "智也", "舞", "大輔", "沙織", "俊介", "奈央", "真司", "あゆみ", "修", "恵", "剛", "美穂", "聡", "亮", "香織", "雅人", "由美", "拓也", "愛", "淳", "舞子", "健太", "紀子"];
    const handleWords = ["kenji", "misa", "kazu", "kei", "shota", "yui", "koba", "aya", "taku", "ken", "yu", "rie", "tatsu", "yoshi", "zaw", "tara", "hana", "yoko", "nao", "mayu", "taka", "yo", "kazu", "chi", "hiro", "yuka", "tomo", "mai", "dai", "sao", "shun", "nao", "shin", "ayu", "osamu", "megu", "go", "miho", "satoshi", "ryo", "kaori", "masato", "yumi", "taku", "ai", "jun", "maiko", "kenta", "nori"];
    const handleSuffixes = ["_s88", "_cat", "19", "_w", "_ito", "_naka", "99", "_k", "_y", "1020", "_chan", "_flower", "_mori", "_junk", "life", "_dev", "_gamer", "0902", "_x", "12", "7", "_b", "999", "88", "1", "00", "77", "_m", "4", "3", "_z", "_web", "_net", "8", "6", "5", "_app", "777", "55", "_prist"];

    const victimList = [];
    // 5列で均等に並べるため、5の倍数（595人）にする
    for (let i = 0; i < 595; i++) {
      const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
      const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
      const hw = handleWords[Math.floor(Math.random() * handleWords.length)];
      const hs = handleSuffixes[Math.floor(Math.random() * handleSuffixes.length)];
      victimList.push({
        real: `${ln} ${fn}`,
        handle: `${hw}${hs}`
      });
    }

    // 名簿を5列グリッドで描画 (余計な装飾は一切排除したフラットな白文字)
    victimList.forEach(victim => {
      const item = document.createElement('div');
      item.className = 'pip-registry-item';
      item.innerText = `${victim.real} @${victim.handle}`;
      scrollWrapper.appendChild(item);
    });

    // リストの最後にプレイヤー本人の本名とIDを追加
    const playerItem = document.createElement('div');
    playerItem.className = 'pip-registry-item';
    playerItem.innerText = `${this.playerRealName} @${this.playerHandle}`;
    scrollWrapper.appendChild(playerItem);

    // 淡々とスクロール開始 (一時停止なしで完全に見切れるまで流し切る)
    let currentBottom = -320; // 595人の膨大な名簿に対応するため、かなり深い初期位置からスタート
    const scrollSpeed = 0.58;  // 人数が増えたため、少しスクロール速度を上げてテンポ良く見せる

    const scrollInterval = setInterval(() => {
      currentBottom += scrollSpeed;
      scrollWrapper.style.bottom = `${currentBottom}%`;

      // プレイヤー名要素の位置を取得し、画面内に出現した瞬間を100%確実に検知！
      const playerRect = playerItem.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      // プレイヤー名が画面の下端から出現し、確実に見え始めた瞬間 (下端から50px以上入ったタイミング)
      if (playerRect.top > 0 && playerRect.top < viewportHeight - 50) {
        clearInterval(scrollInterval); // スクロール終了
        this.audio.stopEmergencyTone(); // 「ピー」音をブツッと強制停止

        // ディレイなしでいきなり404エラー画面へパッと切り替える（囁きやシャットダウンは完全に排除）
        this.mainRegistry.style.display = 'none';
        this.climaxOverlay.classList.remove('active');
        
        // 404画面を最前面に表示
        this.gameoverScreen.style.display = 'block';
      }
    }, 20);
  }

  // ==========================================
  // 【フェーズ 3】 PC強制終了（シャットダウン）シミュレーション
  // ==========================================
  triggerShutdownSequence() {
    this.shutdownScreen.style.display = 'flex';
    this.audio.stopAll();

    setTimeout(() => {
      this.shutdownScreen.style.display = 'none';
      this.crtDot.classList.add('crt-shutdown-active');

      setTimeout(() => {
        this.crtDot.classList.remove('crt-shutdown-active');
        this.climaxOverlay.classList.remove('active');
        
        // CSS transitionの競合を回避するため、displayをblockで直接最前面に上書き表示
        this.gameoverScreen.style.display = 'block';
      }, 3500);

    }, 4500);
  }

  // PiP非対応環境用のフォールバックポップアップ
  fallbackPiPPopupSequence() {
    const fallbackContainer = document.createElement('div');
    fallbackContainer.className = 'win98-popup';
    fallbackContainer.style.position = 'absolute';
    fallbackContainer.style.left = `${(window.innerWidth - 400) / 2}px`;
    fallbackContainer.style.top = `${(window.innerHeight - 250) / 2}px`;
    fallbackContainer.style.zIndex = '1000';
    fallbackContainer.style.backgroundColor = '#0000ff';
    fallbackContainer.style.border = 'none';
    fallbackContainer.style.cursor = 'pointer';

    fallbackContainer.innerHTML = `
      <div id="pip-click-container" style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; text-align: center; padding: 20px;">
        <div class="popup-main-text" id="pip-main-text" style="color: #ffffff; font-size: 1.6rem; font-weight: 700; font-family: 'Noto Sans JP', sans-serif; letter-spacing: 3px; word-break: break-all; white-space: pre-wrap; text-shadow: 0 0 8px rgba(255,255,255,0.7);">あなたは　　　　　　　ですか？</div>
      </div>
    `;

    document.body.appendChild(fallbackContainer);
    
    this.pipWindow = {
      document: document,
      close: () => {
        fallbackContainer.remove();
        this.startFullscreenClimaxRegistry();
      }
    };

    this.speech.speakGibberish("あなたは");

    fallbackContainer.addEventListener('click', () => {
      this.advancePiPPopup();
    });
  }

  resetGame() {
    this.audio.stopAll();
    this.speech.cancel();
    
    this.currentPopupState = 0;
    this.state3PopupCount = 0;
    this.climaxStarted = false;
    if (this.state3Interval) clearInterval(this.state3Interval);
    
    if (this.summonTimeout) {
      clearTimeout(this.summonTimeout);
      this.summonTimeout = null;
    }

    if (this.pipWindow) {
      this.tempSuppressEscapeBlocker = true;
      try { this.pipWindow.close(); } catch(e) {}
      this.pipWindow = null;
    }
    
    // 模擬ポップアップをクリーンアップ
    const container = document.getElementById('simulated-popups-container');
    if (container) {
      container.innerHTML = '';
      container.style.display = 'none';
    }
    
    document.body.style.backgroundColor = '';
    this.gameoverScreen.style.display = 'none';
    this.gameoverScreen.classList.remove('active');
    this.climaxOverlay.classList.remove('active');
    this.wikiView.classList.remove('active');
    this.xView.classList.remove('active');
    this.appView.classList.remove('active');
    this.mainRegistry.style.display = 'none';
    this.escapeBlocker.classList.remove('active');
    
    // リセット時にCRT走査線エフェクトを復元
    document.body.classList.add('crt-scanlines');
    
    this.setupScreen.classList.add('active');
    this.audio.initialize();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new BlueRoomGame();
});
