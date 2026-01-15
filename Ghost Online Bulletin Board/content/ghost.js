/**
 * ぬりかべゴースト - メインUI要素
 */

// 翻訳オブジェクト
const translations = {
  ja: {
    // フィルターボタン
    filterReplied: '返信',
    filterRepliedTooltip: '自分が返信したツリーの大本から表示',
    // ボタン
    reload: 'リロード',
    maximize: '最大化',
    close: '閉じる',
    post: '投稿',
    cancel: 'キャンセル',
    save: '保存',
    // コメント
    postComment: 'コメントを投稿',
    commentPlaceholder: 'コメントを入力してください（最大256文字）',
    noComments: 'コメントはありません',
    noCommentsHint: '下のフォームからコメントを投稿できます',
    // アクション
    like: 'いいね',
    likeTooltip: 'いいねを付ける',
    unlikeTooltip: 'いいねを解除',
    reply: '返信',
    replyTooltip: '返信する',
    user: '人物',
    userTooltip: 'ユーザーページを開く',
    showRoot: '大本を表示',
    showRootTooltip: '大本を表示',
    // 通知
    unreadComments: '未読のコメントがあります',
    unreadCommentsCount: '未読のコメントが{count}件あります',
    // エラー・メッセージ
    commentRequired: 'コメントを入力してください',
    commentTooLong: 'コメントは256文字以内で入力してください',
    postFailed: '投稿に失敗しました: {error}',
    posting: '投稿中...',
    postSuccess: '投稿しました',
    loading: '読み込み中...',
    error: 'エラー: {error}',
    // テスト用
    replyTestMessage: '返信機能はテスト用です。実際のAPIは今後実装します。',
    showRootTestMessage: '大本表示機能はテスト用です。実際のAPIは今後実装します。',
    // ページネーション
    prev: '前へ',
    next: '次へ',
    page: 'ページ',
    showAll: '全部表示',
    backToPage: 'ページ表示に戻す',
  },
  en: {
    // Filter buttons
    filterReplied: 'Replied',
    filterRepliedTooltip: 'Show threads you replied to from the root',
    // Buttons
    reload: 'Reload',
    maximize: 'Maximize',
    close: 'Close',
    post: 'Post',
    cancel: 'Cancel',
    save: 'Save',
    // Comments
    postComment: 'Post Comment',
    commentPlaceholder: 'Enter your comment (max 256 characters)',
    noComments: 'No comments',
    noCommentsHint: 'You can post a comment using the form below',
    // Actions
    like: 'Like',
    likeTooltip: 'Like this comment',
    unlikeTooltip: 'Unlike this comment',
    reply: 'Reply',
    replyTooltip: 'Reply to this comment',
    user: 'User',
    userTooltip: 'Open user page',
    showRoot: 'Show Root',
    showRootTooltip: 'Show root comment',
    // Notifications
    unreadComments: 'You have unread comments',
    unreadCommentsCount: 'You have {count} unread comments',
    // Errors & Messages
    commentRequired: 'Please enter a comment',
    commentTooLong: 'Comment must be 256 characters or less',
    postFailed: 'Failed to post: {error}',
    posting: 'Posting...',
    postSuccess: 'Posted successfully',
    loading: 'Loading...',
    error: 'Error: {error}',
    // Test messages
    replyTestMessage: 'Reply feature is for testing. Actual API will be implemented later.',
    showRootTestMessage: 'Show root feature is for testing. Actual API will be implemented later.',
    // Pagination
    prev: 'Prev',
    next: 'Next',
    page: 'Page',
    showAll: 'Show All',
    backToPage: 'Back to Pages',
  }
};

/**
 * 言語を取得
 */
function getLanguage() {
  // Chrome拡張機能のUI言語を優先的に取得
  let lang = 'en';
  
  try {
    // chrome.i18nが利用可能な場合（拡張機能コンテキスト）
    if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
      lang = chrome.i18n.getUILanguage();
      console.log('[Language] chrome.i18n.getUILanguage():', lang);
    } else {
      // 通常のWebページコンテキスト
      lang = navigator.language || navigator.userLanguage || 'en';
      console.log('[Language] navigator.language:', lang);
    }
  } catch (error) {
    // フォールバック
    lang = navigator.language || navigator.userLanguage || 'en';
    console.log('[Language] Fallback to navigator.language:', lang);
  }
  
  // 言語コードの最初の2文字を取得（例: 'ja-JP' -> 'ja'）
  const langCode = lang.split('-')[0].toLowerCase();
  console.log('[Language] langCode:', langCode);
  
  // 日本語以外は英語で表示
  const result = langCode === 'ja' ? 'ja' : 'en';
  console.log('[Language] Selected language:', result);
  return result;
}

/**
 * 翻訳を取得
 */
function t(key, params = {}) {
  const lang = getLanguage();
  const translation = translations[lang]?.[key] || translations.en[key] || key;
  
  // パラメータを置換（例: {count} -> 実際の値）
  return translation.replace(/\{(\w+)\}/g, (match, paramKey) => {
    return params[paramKey] !== undefined ? params[paramKey] : match;
  });
}

class NurikabeGhost {
  constructor() {
    this.ghostElement = null;
    this.notificationElement = null;
    this.boardElement = null; // 掲示板要素
    this.currentState = 'normal'; // normal, hover, has-comments, has-unread
    this.isBoardVisible = false;
    this.unreadCount = 0;
    this.commentCount = 0; // コメント数
    this.wheelListener = null;
    this.theme = 'light'; // 'light' or 'dark'
    // キャッシュ関連
    this.commentCache = new Map(); // コメントキャッシュ (commentId -> comment)
    this.cacheTimestamp = null; // キャッシュのタイムスタンプ
    this.isSyncing = false; // 同期中フラグ
    this.hasNoComments = false; // レスがないことが確認済みかどうか
    // レス番関連
    this.commentNumbers = new Map(); // commentId -> レス番
    this.maxCommentNumber = 0; // 最大レス番
    // ページネーション関連
    this.currentPage = 1; // 現在のページ
    this.commentsPerPage = 50; // 1ページあたりのコメント数
    this.maxPages = 20; // 最大ページ数
    this.showAll = false; // 全部表示フラグ
    // >>Nポップアップ関連
    this.popupWindows = new Map(); // parentId -> popup element
    this.isCreatingBoard = false; // 掲示板作成中のフラグ（二重作成を防ぐ）
    this.isInGhostArea = false; // ゴーストエリア内にいるかのフラグ
    this.currentMouseX = 0; // 現在のマウスX座標
    this.currentMouseY = 0; // 現在のマウスY座標
    
    console.log('[NurikabeGhost] コンストラクタ呼び出し');
    
    // ストレージ変更を監視してテーマを更新
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        let themeChanged = false;
        
        if (changes.theme) {
          console.log('[NurikabeGhost] テーマ変更検知 (theme):', changes.theme.newValue, 'oldValue:', changes.theme.oldValue);
        this.theme = changes.theme.newValue || 'light';
          themeChanged = true;
        } else if (changes.darkMode) {
          console.log('[NurikabeGhost] テーマ変更検知 (darkMode):', changes.darkMode.newValue, 'oldValue:', changes.darkMode.oldValue);
          this.theme = changes.darkMode.newValue ? 'dark' : 'light';
          themeChanged = true;
        }
        
        if (themeChanged) {
        console.log('[NurikabeGhost] テーマを更新:', this.theme);
        this.applyTheme();
        }
      }
    });
    
    this.init();
    
    // バックグラウンド同期を開始（他の処理の邪魔にならないよう）
    setTimeout(() => {
      this.syncCommentsInBackground();
      // 定期的に同期（30分ごと）- KVの読み書きを減らすため
      setInterval(() => {
        this.syncCommentsInBackground();
      }, 30 * 60 * 1000);
    }, 1000);
  }
  
  /**
   * 初期化
   */
  async init() {
    console.log('[NurikabeGhost] init() 呼び出し, readyState:', document.readyState);
    
    // テーマ設定を読み込み
    await this.loadTheme();
    
    // DOMが読み込まれるまで待機
    if (document.readyState === 'loading') {
      console.log('[NurikabeGhost] DOMContentLoaded待機中');
      document.addEventListener('DOMContentLoaded', () => {
        console.log('[NurikabeGhost] DOMContentLoaded発火');
        this.createGhost();
      });
    } else {
      console.log('[NurikabeGhost] DOM既に読み込み済み、即座にcreateGhost()呼び出し');
      this.createGhost();
    }
  }
  
  /**
   * テーマ設定を読み込み
   */
  async loadTheme() {
    try {
      const result = await chrome.storage.local.get(['theme', 'darkMode']);
      
      // themeキーが存在する場合はそれを使用
      if (result.theme) {
        this.theme = result.theme;
      } else if (result.darkMode !== undefined) {
        // darkModeキーが存在する場合は、trueなら'dark'、falseなら'light'に変換
        this.theme = result.darkMode ? 'dark' : 'light';
      } else {
        // どちらも存在しない場合はデフォルトで'light'
        this.theme = 'light';
      }
      
      console.log('[NurikabeGhost] テーマ読み込み:', this.theme, 'storage:', { theme: result.theme, darkMode: result.darkMode });
    } catch (error) {
      console.error('[NurikabeGhost] テーマ読み込みエラー:', error);
      this.theme = 'light';
    }
  }
  
  /**
   * テーマを適用
   */
  applyTheme() {
    if (!this.boardElement) {
      console.log('[NurikabeGhost] applyTheme() - 掲示板要素が存在しないためスキップ');
      return;
    }
    
    const isDark = this.theme === 'dark';
    console.log('[NurikabeGhost] applyTheme() - テーマ:', this.theme, 'isDark:', isDark);
    
    // 掲示板にテーマクラスを追加（既存のクラスを削除してから追加）
    this.boardElement.classList.remove('theme-dark', 'theme-light');
    if (isDark) {
      this.boardElement.classList.add('theme-dark');
      console.log('[NurikabeGhost] ダークテーマクラスを追加, classList:', this.boardElement.classList.toString());
    } else {
      this.boardElement.classList.add('theme-light');
      console.log('[NurikabeGhost] ライトテーマクラスを追加, classList:', this.boardElement.classList.toString());
    }
    
    // テキストエリアのスタイルを明示的に更新
    const textarea = this.boardElement.querySelector('.nurikabe-board-post-form textarea');
    if (textarea) {
      if (isDark) {
        textarea.style.setProperty('background', '#2d2d2d', 'important');
        textarea.style.setProperty('color', '#f5f5f5', 'important');
        textarea.style.setProperty('border-color', '#555555', 'important');
      } else {
        textarea.style.setProperty('background', '#ffffff', 'important');
        textarea.style.setProperty('color', '#000000', 'important');
        textarea.style.setProperty('border-color', '#cccccc', 'important');
      }
      console.log('[NurikabeGhost] テキストエリアのスタイルを更新, isDark:', isDark);
    }
    
    // テーマ変更時にコメントも再描画
    if (this.isBoardVisible) {
      console.log('[NurikabeGhost] テーマ変更により掲示板を再描画');
      this.reloadBoard();
    }
  }
  
  /**
   * ゴースト要素の作成
   */
  createGhost() {
    console.log('[NurikabeGhost] createGhost() 開始');
    console.log('[NurikabeGhost] document.body存在:', !!document.body);
    
    // 既に存在する場合は削除
    const existing = document.getElementById('nurikabe-ghost');
    if (existing) {
      console.log('[NurikabeGhost] 既存のゴースト要素を削除');
      existing.remove();
    }
    
    // ゴースト要素を作成
    this.ghostElement = document.createElement('div');
    this.ghostElement.id = 'nurikabe-ghost';
    this.ghostElement.className = 'nurikabe-ghost state-normal';
    console.log('[NurikabeGhost] ゴースト要素作成:', this.ghostElement);
    
    // ホイールイベント用の領域を作成
    const wheelArea = document.createElement('div');
    wheelArea.className = 'nurikabe-ghost-wheel-area';
    this.ghostElement.appendChild(wheelArea);
    console.log('[NurikabeGhost] ホイール領域作成');
    
    // 通知要素を作成
    this.notificationElement = document.createElement('div');
    this.notificationElement.id = 'nurikabe-notification';
    this.notificationElement.className = 'nurikabe-notification hidden';
    this.notificationElement.textContent = t('unreadComments');
    this.notificationElement.addEventListener('click', () => this.hideNotification());
    console.log('[NurikabeGhost] 通知要素作成');
    
    // DOMに追加
    if (!document.body) {
      console.error('[NurikabeGhost] document.bodyが存在しません！');
      return;
    }
    
    document.body.appendChild(this.ghostElement);
    document.body.appendChild(this.notificationElement);
    console.log('[NurikabeGhost] DOMに追加完了');
    console.log('[NurikabeGhost] ゴースト要素の位置:', this.ghostElement.getBoundingClientRect());
    
    // イベントリスナーの設定
    this.attachEventListeners();
    
    // 状態の更新（ストレージから読み込み）
    this.loadState();
    
    console.log('[NurikabeGhost] createGhost() 完了');
  }
  
  /**
   * イベントリスナーの設定
   */
  attachEventListeners() {
    console.log('[NurikabeGhost] attachEventListeners() 開始');
    
    if (!this.ghostElement) {
      console.error('[NurikabeGhost] ghostElementが存在しません！');
      return;
    }
    
    // マウス位置を追跡（documentレベルで監視）
    document.addEventListener('mousemove', (e) => {
      this.currentMouseX = e.clientX;
      this.currentMouseY = e.clientY;
      this.checkMousePosition(e.clientX, e.clientY);
    });
    
    // ホイールイベント（documentレベルで監視）
    // pointer-events: none にしているため、この要素に直接イベントリスナーを追加しても動作しません
    // そのため、documentレベルで監視し、isInGhostAreaで判定します
    document.addEventListener('wheel', (e) => {
      // ゴーストエリア内でのホイールイベントのみ処理
      if (!this.isInGhostArea) return;
      
      // ホイールイベントを処理
      this.handleWheel(e);
    }, { capture: true, passive: false });
    
    console.log('[NurikabeGhost] attachEventListeners() 完了');
  }
  
  /**
   * マウス位置がゴーストエリア内かどうかを判定
   */
  checkMousePosition(mouseX, mouseY) {
    if (!this.ghostElement) return;
    
    const rect = this.ghostElement.getBoundingClientRect();
    let isInArea = mouseX >= rect.left && mouseX <= rect.right && 
                   mouseY >= rect.top && mouseY <= rect.bottom;
    
    // 最大化時は、掲示板の上にある場合もゴーストエリア外と判定
    if (this.isMaximized && this.boardElement) {
      const boardRect = this.boardElement.getBoundingClientRect();
      // 掲示板の上にある場合はゴーストエリア外
      if (mouseX >= boardRect.left && mouseX <= boardRect.right &&
          mouseY >= boardRect.top && mouseY <= boardRect.bottom) {
        isInArea = false;
      }
    }
    
    if (isInArea && !this.isInGhostArea) {
      // ゴーストエリアに入った
      this.enterGhostArea();
    } else if (!isInArea && this.isInGhostArea) {
      // ゴーストエリアから出た
      this.leaveGhostArea();
    }
  }
  
  /**
   * ゴーストエリアに入った時の処理
   */
  enterGhostArea() {
    this.isInGhostArea = true;
    console.log('[NurikabeGhost] ゴーストエリアに入りました');
    
    // ホバー状態に変更
    this.updateState('hover');
  }
  
  /**
   * ゴーストエリアから出た時の処理
   */
  leaveGhostArea() {
    this.isInGhostArea = false;
    console.log('[NurikabeGhost] ゴーストエリアから出ました');
    
    // 元の状態に戻す
    const targetState = this.getStateFromData();
    this.updateState(targetState);
  }
  
  /**
   * マウスがゴーストエリア内かどうかを判定
   */
  isMouseInGhostArea(x, y) {
    if (!this.ghostElement) return false;
    const rect = this.ghostElement.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }
  
  /**
   * ホイールイベントの処理
   */
  handleWheel(e) {
    console.log('[NurikabeGhost] handleWheel() 呼び出し, deltaY:', e.deltaY, 'isBoardVisible:', this.isBoardVisible);
    
    const deltaY = e.deltaY;
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    
    // 掲示板が表示されている場合の処理
    if (this.isBoardVisible) {
      // マウス位置が掲示板のコンテンツエリア内にあるかチェック
      const contentArea = this.boardElement?.querySelector('.nurikabe-board-content');
      if (contentArea) {
        const contentRect = contentArea.getBoundingClientRect();
        const isMouseInContentArea = mouseX >= contentRect.left && mouseX <= contentRect.right &&
                                     mouseY >= contentRect.top && mouseY <= contentRect.bottom;
        
        // マウスがコンテンツエリア内にある場合のみ、コンテンツエリアのスクロールを処理
        if (isMouseInContentArea) {
          const isScrollable = contentArea.scrollHeight > contentArea.clientHeight;
          const isAtTop = contentArea.scrollTop <= 1; // 1pxの誤差を許容
          const isAtBottom = contentArea.scrollTop + contentArea.clientHeight >= contentArea.scrollHeight - 1;
          
          console.log('[NurikabeGhost] コンテンツエリア状態:', { 
            isScrollable, 
            isAtTop, 
            isAtBottom, 
            scrollTop: contentArea.scrollTop, 
            scrollHeight: contentArea.scrollHeight, 
            clientHeight: contentArea.clientHeight
          });
          
          // スクロール可能な場合
          if (isScrollable) {
            // 上方向にスクロールしようとして、すでに最上部の場合は背景への透過を防ぐ
            if (deltaY < 0 && isAtTop) {
              console.log('[NurikabeGhost] コンテンツエリア最上部、背景への透過を防止');
              e.preventDefault();
              e.stopPropagation();
              return;
            }
            // 下方向にスクロールしようとして、すでに最下部の場合は背景への透過を防ぐ
            if (deltaY > 0 && isAtBottom) {
              console.log('[NurikabeGhost] コンテンツエリア最下部、背景への透過を防止');
              e.preventDefault();
              e.stopPropagation();
              return;
            }
            // スクロール可能な場合でも、ゴーストエリア内では背景への透過を防ぐ
            // コンテンツエリア内でスクロールするが、背景には透過しない
            console.log('[NurikabeGhost] コンテンツエリア内でスクロール、背景への透過を防止');
            e.preventDefault();
            e.stopPropagation();
            // コンテンツエリアをスクロール
            contentArea.scrollTop += deltaY;
            return;
          }
        }
      }
      
      // コンテンツエリア外、またはスクロール不可能な場合
      // 上スクロールの場合は掲示板を非表示にする
      if (deltaY < 0) {
        console.log('[NurikabeGhost] 掲示板表示中、上スクロールで非表示');
        e.preventDefault();
        e.stopPropagation();
        this.hideBoard();
        return;
      }
      
      // 下スクロールの場合は背景への透過を防ぐ
      console.log('[NurikabeGhost] 掲示板表示中、背景への透過を防止');
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    
    // 掲示板が非表示の場合のみ、表示/非表示を切り替え
    if (deltaY > 0) {
      // 下スクロール: 掲示板を表示
      console.log('[NurikabeGhost] 下スクロール検知、掲示板を表示');
      e.preventDefault();
      e.stopPropagation();
      this.showBoard();
    } else if (deltaY < 0) {
      // 上スクロール: 掲示板を非表示（既に非表示の場合は何もしない）
      console.log('[NurikabeGhost] 上スクロール検知（掲示板は既に非表示）');
    }
  }
  
  /**
   * 掲示板を表示
   */
  showBoard() {
    console.log('[NurikabeGhost] showBoard() 呼び出し, isBoardVisible:', this.isBoardVisible, 'isCreatingBoard:', this.isCreatingBoard);
    
    // 既に表示されている、または作成中の場合はスキップ
    if (this.isBoardVisible || this.isCreatingBoard) {
      console.log('[NurikabeGhost] 既に表示されているか作成中のためスキップ');
      return;
    }
    
    this.isBoardVisible = true;
    console.log('[NurikabeGhost] isBoardVisibleをtrueに設定');
    
    // 掲示板要素を作成または表示
    if (!this.boardElement) {
      console.log('[NurikabeGhost] 掲示板要素を新規作成');
      this.isCreatingBoard = true; // 作成中フラグを設定
      try {
        this.createBoardElement();
      } finally {
        this.isCreatingBoard = false; // 作成完了（エラーが発生してもリセット）
      }
    } else {
      console.log('[NurikabeGhost] 既存の掲示板要素を表示');
    }
    
    if (this.boardElement) {
      this.boardElement.style.display = 'flex';
      console.log('[NurikabeGhost] 掲示板要素を表示, display:', this.boardElement.style.display);
      console.log('[NurikabeGhost] 掲示板要素の位置:', this.boardElement.getBoundingClientRect());
      
      // コメントを読み込む（エラーが発生しても掲示板は表示し続ける）
      this.reloadBoard().catch(error => {
        console.error('[NurikabeGhost] コメント読み込みエラー:', error);
        // エラーが発生しても掲示板は表示し続ける（エラーメッセージはreloadBoard内で表示される）
      });
    } else {
      console.error('[NurikabeGhost] 掲示板要素が作成できませんでした！');
      this.isBoardVisible = false; // 作成失敗時はフラグをリセット
    }
    
    this.saveState();
    console.log('[NurikabeGhost] showBoard() 完了');
  }
  
  /**
   * 掲示板を非表示
   */
  hideBoard() {
    console.log('[NurikabeGhost] hideBoard() 呼び出し, isBoardVisible:', this.isBoardVisible);
    
    if (!this.isBoardVisible) {
      console.log('[NurikabeGhost] 既に非表示のためスキップ');
      return;
    }
    
    this.isBoardVisible = false;
    console.log('[NurikabeGhost] isBoardVisibleをfalseに設定');
    
    if (this.boardElement) {
      this.boardElement.style.display = 'none';
      console.log('[NurikabeGhost] 掲示板要素を非表示, display:', this.boardElement.style.display);
    } else {
      console.warn('[NurikabeGhost] 掲示板要素が存在しません');
    }
    
    // 掲示板を閉じた時に、最後に閲覧したコメントIDを保存
    this.markBoardAsVisited();
    
    this.saveState();
    console.log('[NurikabeGhost] hideBoard() 完了');
  }
  
  /**
   * 掲示板要素の作成
   */
  createBoardElement() {
    console.log('[NurikabeGhost] createBoardElement() 開始');
    
    // テーマに応じた色を事前に設定
    const isDark = this.theme === 'dark';
    
    // 既存の要素を削除（複数存在する可能性があるため、すべて削除）
    let existingCount = 0;
    while (true) {
      const existing = document.getElementById('nurikabe-board');
      if (existing) {
        console.log('[NurikabeGhost] 既存の掲示板要素を削除 #' + (existingCount + 1));
        existing.remove();
        existingCount++;
      } else {
        break;
      }
    }
    if (existingCount > 0) {
      console.log('[NurikabeGhost] 合計 ' + existingCount + ' 個の既存要素を削除しました');
    }
    
    // this.boardElementもクリア（念のため）
    if (this.boardElement && !this.boardElement.parentNode) {
      this.boardElement = null;
    }
    
    // デフォルトサイズを保存
    this.defaultWidth = '80%';
    this.defaultMaxWidth = '800px';
    this.defaultMaxHeight = '70vh';
    this.defaultTop = '15px';
    this.defaultLeft = '50%';
    this.defaultTransform = 'translateX(-50%)';
    this.isMaximized = false;
    
    // 掲示板要素を作成
    this.boardElement = document.createElement('div');
    this.boardElement.id = 'nurikabe-board';
    this.boardElement.className = 'nurikabe-board';
    
    // テーマを適用
    this.applyTheme();
    
    // 掲示板が表示されている間、背景へのホイールスクロール透過を防ぐ
    this.boardElement.addEventListener('wheel', (e) => {
      console.log('[NurikabeGhost] 掲示板内wheelイベント, target:', e.target, 'isBoardVisible:', this.isBoardVisible);
      
      // 掲示板が表示されている場合のみ処理
      if (!this.isBoardVisible) {
        return;
      }
      
      // コンテンツエリア内でのスクロールをチェック
      const contentArea = this.boardElement.querySelector('.nurikabe-board-content');
      if (contentArea && contentArea.contains(e.target)) {
        const isScrollable = contentArea.scrollHeight > contentArea.clientHeight;
        const isAtTop = contentArea.scrollTop <= 1; // 1pxの誤差を許容
        const isAtBottom = contentArea.scrollTop + contentArea.clientHeight >= contentArea.scrollHeight - 1;
        
        console.log('[NurikabeGhost] コンテンツエリア状態:', { 
          isScrollable, 
          isAtTop, 
          isAtBottom, 
          scrollTop: contentArea.scrollTop, 
          scrollHeight: contentArea.scrollHeight, 
          clientHeight: contentArea.clientHeight 
        });
        
        // スクロール可能な場合
        if (isScrollable) {
          // 上方向にスクロールしようとして、すでに最上部の場合は背景への透過を防ぐ
          if (e.deltaY < 0 && isAtTop) {
            console.log('[NurikabeGhost] コンテンツエリア最上部、背景への透過を防止');
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          // 下方向にスクロールしようとして、すでに最下部の場合は背景への透過を防ぐ
          if (e.deltaY > 0 && isAtBottom) {
            console.log('[NurikabeGhost] コンテンツエリア最下部、背景への透過を防止');
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          // スクロール可能な場合でも、ゴーストエリア内では背景への透過を防ぐ
          // コンテンツエリア内でスクロールするが、背景には透過しない
          console.log('[NurikabeGhost] コンテンツエリア内でスクロール、背景への透過を防止');
          e.preventDefault();
          e.stopPropagation();
          // コンテンツエリアをスクロール
          contentArea.scrollTop += e.deltaY;
          return;
        }
      }
      
      // それ以外の場合は背景への透過を防ぐ
      console.log('[NurikabeGhost] 背景への透過を防止');
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
    
    this.updateBoardStyle();
    
    // タイトルバーを作成（テーマに応じた色を設定）
    const titleBarBorder = isDark ? '#444444' : '#e0e0e0';
    const titleColor = isDark ? '#f5f5f5' : '#0066cc';
    
    const titleBar = document.createElement('div');
    titleBar.className = 'nurikabe-board-titlebar';
    titleBar.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid ${titleBarBorder} !important;
      cursor: move;
      user-select: none;
      background: transparent !important;
      color: ${isDark ? '#f5f5f5' : '#333333'} !important;
    `;
    
    // タイトル
    const title = document.createElement('h2');
    title.textContent = 'Ghost Online Bulletin Board';
    title.style.cssText = `margin: 0 !important; color: ${titleColor} !important; flex: 1 !important; font-size: 18px !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important; font-weight: 600 !important; line-height: 1.4 !important; background: transparent !important;`;
    titleBar.appendChild(title);
    
    // フィルターボタンは削除（返信機能を削除したため）
    
    // フォローボタン
    const followButton = document.createElement('button');
    followButton.className = 'board-follow-btn';
    // URLを正規化（クエリパラメータを除去）
    const urlObj = new URL(window.location.href);
    const normalizedUrl = urlObj.origin + urlObj.pathname;
    followButton.dataset.pageUrl = normalizedUrl;
    followButton.style.cssText = `
      background: transparent !important;
      border: none !important;
      cursor: pointer !important;
      font-size: 20px !important;
      padding: 4px 8px !important;
      margin-right: 8px !important;
      transition: all 0.2s !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
    `;
    const followIconColor = isDark ? '#bbbbbb' : '#999999';
    followButton.innerHTML = `<span class="follow-icon" style="color: ${followIconColor} !important;">☆</span>`;
    followButton.title = 'フォロー/アンフォロー';
    followButton.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      // 重複クリックを防ぐ
      if (followButton.disabled) {
        return;
      }
      // URLを正規化（クエリパラメータを除去）
      const urlObj = new URL(window.location.href);
      const normalizedUrl = urlObj.origin + urlObj.pathname;
      await this.toggleBoardFollow(normalizedUrl);
    }, { once: false });
    titleBar.appendChild(followButton);
    
    // フォロー状態を確認
    this.checkBoardFollowStatus(window.location.href).then(isFollowing => {
      this.updateFollowButton(window.location.href, isFollowing);
    });
    
    // ボタンコンテナ
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = 'display: flex; gap: 8px; align-items: center;';
    
    // リロードボタン（テーマに応じた色を設定）
    const btnBg = isDark ? '#3a3a3a' : '#f0f0f0';
    const btnBorder = isDark ? '#555555' : '#cccccc';
    const btnColor = isDark ? '#f5f5f5' : '#333333';
    
    const reloadButton = document.createElement('button');
    reloadButton.textContent = '↺';
    reloadButton.title = t('reload');
    reloadButton.className = 'nurikabe-board-btn reload-btn';
    reloadButton.style.cssText = `
      background: ${btnBg} !important;
      border: 1px solid ${btnBorder} !important;
      border-radius: 4px !important;
      width: 28px !important;
      height: 28px !important;
      min-width: 28px !important;
      min-height: 28px !important;
      max-width: 28px !important;
      max-height: 28px !important;
      cursor: pointer !important;
      font-size: 16px !important;
      line-height: 1 !important;
      padding: 0 !important;
      margin: 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      color: ${btnColor} !important;
    `;
    reloadButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.reloadBoard();
    });
    buttonContainer.appendChild(reloadButton);
    
    // 最大化ボタン（テーマに応じた色を設定）
    const maximizeButton = document.createElement('button');
    maximizeButton.textContent = '□';
    maximizeButton.title = t('maximize');
    maximizeButton.className = 'nurikabe-board-btn maximize-btn';
    maximizeButton.style.cssText = `
      background: ${btnBg} !important;
      border: 1px solid ${btnBorder} !important;
      border-radius: 4px !important;
      width: 28px !important;
      height: 28px !important;
      min-width: 28px !important;
      min-height: 28px !important;
      max-width: 28px !important;
      max-height: 28px !important;
      cursor: pointer !important;
      font-size: 16px !important;
      line-height: 1 !important;
      padding: 0 !important;
      margin: 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      color: ${btnColor} !important;
    `;
    maximizeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMaximize();
    });
    buttonContainer.appendChild(maximizeButton);
    
    // 閉じるボタン（テーマに応じた色を設定）
    const closeButton = document.createElement('button');
    closeButton.textContent = '×';
    closeButton.title = t('close');
    closeButton.className = 'nurikabe-board-btn close-btn';
    closeButton.style.cssText = `
      background: ${btnBg} !important;
      border: 1px solid ${btnBorder} !important;
      border-radius: 4px !important;
      width: 28px !important;
      height: 28px !important;
      min-width: 28px !important;
      min-height: 28px !important;
      max-width: 28px !important;
      max-height: 28px !important;
      cursor: pointer !important;
      font-size: 16px !important;
      line-height: 1 !important;
      padding: 0 !important;
      margin: 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      color: ${btnColor} !important;
    `;
    closeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideBoard();
    });
    buttonContainer.appendChild(closeButton);
    
    titleBar.appendChild(buttonContainer);
    this.boardElement.appendChild(titleBar);
    
    // コンテンツエリア（コメント表示用、テーマに応じた色を設定）
    const contentAreaColor = isDark ? '#cccccc' : '#666666';
    const contentArea = document.createElement('div');
    contentArea.className = 'nurikabe-board-content';
    contentArea.style.cssText = `flex: 1; overflow-y: auto; min-height: 0; padding: 10px; color: ${contentAreaColor} !important; background: transparent !important;`;
    this.boardElement.appendChild(contentArea);
    
    // コメントリストエリア
    const commentsList = document.createElement('div');
    commentsList.className = 'nurikabe-board-comments-list';
    commentsList.style.cssText = 'min-height: 100px;';
    contentArea.appendChild(commentsList);
    
    // コメント投稿フォーム（常に表示されるように下部に配置、テーマに応じた色を設定）
    const postFormBg = isDark ? '#252525' : '#f9f9f9';
    const postFormBorder = isDark ? '#444444' : '#0066cc';
    const formTitleColor = isDark ? '#f5f5f5' : '#0066cc';
    const textareaBg = isDark ? '#2d2d2d' : '#ffffff';
    const textareaColor = isDark ? '#f5f5f5' : '#000000';
    const textareaBorder = isDark ? '#555555' : '#cccccc';
    
    const postForm = document.createElement('div');
    postForm.className = 'nurikabe-board-post-form';
    postForm.style.cssText = `
      padding: 12px !important;
      border-top: 2px solid ${postFormBorder} !important;
      background: ${postFormBg} !important;
      flex-shrink: 0 !important;
      color: ${isDark ? '#f5f5f5' : '#333333'} !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
    `;
    
    // フォームタイトル
    const formTitle = document.createElement('div');
    formTitle.textContent = t('postComment');
    formTitle.style.cssText = `font-weight: bold !important; margin-bottom: 8px !important; color: ${formTitleColor} !important; font-size: 14px !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;`;
    postForm.appendChild(formTitle);
    
    const textarea = document.createElement('textarea');
    textarea.placeholder = t('commentPlaceholder');
    textarea.maxLength = 256;
    textarea.style.cssText = `
      width: 100% !important;
      min-height: 80px !important;
      padding: 8px !important;
      border: 1px solid ${textareaBorder} !important;
      border-radius: 4px !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      font-size: 14px !important;
      resize: vertical !important;
      box-sizing: border-box !important;
      background: ${textareaBg} !important;
      color: ${textareaColor} !important;
    `;
    postForm.appendChild(textarea);
    
    // 文字数カウントと投稿ボタンのコンテナ
    const formFooter = document.createElement('div');
    formFooter.style.cssText = 'display: flex !important; justify-content: space-between !important; align-items: center !important; margin-top: 8px !important; gap: 8px !important;';
    
    const charCount = document.createElement('div');
    charCount.className = 'nurikabe-board-char-count';
    const charCountColor = isDark ? '#aaaaaa' : '#999999';
    charCount.style.cssText = `font-size: 12px !important; color: ${charCountColor} !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;`;
    charCount.textContent = '0/256';
    formFooter.appendChild(charCount);
    
    const postButton = document.createElement('button');
    postButton.textContent = t('post');
    postButton.style.cssText = `
      padding: 8px 24px !important;
      background: #0066cc !important;
      color: white !important;
      border: none !important;
      border-radius: 4px !important;
      cursor: pointer !important;
      font-size: 14px !important;
      font-weight: bold !important;
      transition: background 0.2s !important;
      box-sizing: border-box !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      margin: 0 !important;
      line-height: 1.4 !important;
      width: auto !important;
      min-width: auto !important;
      max-width: none !important;
      display: inline-block !important;
      flex: none !important;
    `;
    
    // ボタンのスタイルをログに出力（デバッグ用）
    setTimeout(() => {
      const computedStyle = window.getComputedStyle(postButton);
      console.log('[NurikabeGhost] 投稿ボタンのスタイル:', {
        width: computedStyle.width,
        display: computedStyle.display,
        flex: computedStyle.flex,
        minWidth: computedStyle.minWidth,
        maxWidth: computedStyle.maxWidth,
        padding: computedStyle.padding,
        margin: computedStyle.margin,
        boxSizing: computedStyle.boxSizing
      });
    }, 100);
    
    postButton.addEventListener('mouseenter', () => {
      postButton.style.setProperty('background', '#0052a3', 'important');
    });
    postButton.addEventListener('mouseleave', () => {
      postButton.style.setProperty('background', '#0066cc', 'important');
    });
    postButton.addEventListener('click', () => {
      const content = textarea.value.trim();
      if (content) {
        this.handlePostComment(content);
        textarea.value = '';
        charCount.textContent = '0/256';
      }
    });
    formFooter.appendChild(postButton);
    
    postForm.appendChild(formFooter);
    
    // 文字数カウントの更新（テーマに応じた色を設定）
    textarea.addEventListener('input', () => {
      const length = textarea.value.length;
      charCount.textContent = `${length}/256`;
      const warningColor = isDark ? '#ff6666' : '#ff0000';
      const cautionColor = isDark ? '#ffaa66' : '#ff8800';
      const normalColor = isDark ? '#aaaaaa' : '#999999';
      
      if (length > 256) {
        charCount.style.setProperty('color', warningColor, 'important');
      } else if (length > 200) {
        charCount.style.setProperty('color', cautionColor, 'important');
      } else {
        charCount.style.setProperty('color', normalColor, 'important');
      }
    });
    
    // Enterキーでの投稿は無効化（投稿ボタンのみで投稿）
    
    this.boardElement.appendChild(postForm);
    
    // リサイズハンドル
    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'nurikabe-board-resize-handle';
    resizeHandle.style.cssText = `
      position: absolute;
      bottom: 0;
      right: 0;
      width: 20px;
      height: 20px;
      cursor: nwse-resize;
      background: linear-gradient(-45deg, transparent 40%, #ccc 40%, #ccc 45%, transparent 45%, transparent 55%, #ccc 55%, #ccc 60%, transparent 60%);
    `;
    this.setupResizeHandle(resizeHandle);
    this.boardElement.appendChild(resizeHandle);
    
    // ドラッグ機能
    this.setupDrag(titleBar);
    
    // DOMに追加
    if (!document.body) {
      console.error('[NurikabeGhost] document.bodyが存在しません！');
      return;
    }
    
    // DOMに追加（既に追加されていない場合のみ）
    if (!this.boardElement.parentNode) {
      document.body.appendChild(this.boardElement);
      console.log('[NurikabeGhost] 掲示板要素をDOMに追加完了');
    } else {
      console.log('[NurikabeGhost] 掲示板要素は既にDOMに存在します');
    }
    
    // 掲示板の位置を中央にリセット（ドラッグ後の位置をリセット）
    this.resetBoardPosition();
    
    console.log('[NurikabeGhost] 掲示板要素:', this.boardElement);
    console.log('[NurikabeGhost] createBoardElement() 完了');
    
    // 掲示板が表示されたらコメントを読み込む
    // ただし、最初の表示時のみ（リロードボタンでも読み込む）
    // this.reloadBoard(); // 最初から読み込む場合はコメントアウトを外す
  }
  
  /**
   * 掲示板の位置を中央にリセット
   */
  resetBoardPosition() {
    if (!this.boardElement) return;
    
    // 中央配置にリセット
    this.boardElement.style.left = '50%';
    this.boardElement.style.transform = 'translateX(-50%)';
    this.boardElement.style.top = this.defaultTop || '15px';
    this.boardElement.style.width = this.defaultWidth || '80%';
    this.boardElement.style.maxWidth = this.defaultMaxWidth || '800px';
    this.boardElement.style.maxHeight = this.defaultMaxHeight || '70vh';
    
    console.log('[NurikabeGhost] 掲示板の位置を中央にリセット');
  }
  
  /**
   * 掲示板のスタイルを更新
   */
  updateBoardStyle() {
    if (!this.boardElement) return;
    
    if (this.isMaximized) {
      // 最大化時は20pxの余白を設ける（ビューポート基準で計算）
      this.boardElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 20px;
        width: calc(100vw - 40px);
        height: calc(100vh - 40px);
        max-width: calc(100vw - 40px);
        max-height: calc(100vh - 40px);
        background: white;
        border: 2px solid #0066cc;
        border-radius: 8px;
        padding: 20px;
        z-index: 2147483647;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        transform: none;
        box-sizing: border-box;
      `;
    } else {
      this.boardElement.style.cssText = `
        position: fixed;
        top: ${this.defaultTop};
        left: ${this.defaultLeft};
        transform: ${this.defaultTransform};
        width: ${this.defaultWidth};
        max-width: ${this.defaultMaxWidth};
        max-height: ${this.defaultMaxHeight};
        background: white;
        border: 2px solid #0066cc;
        border-radius: 8px;
        padding: 20px;
        z-index: 2147483646;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      `;
    }
  }
  
  /**
   * ドラッグ機能の設定
   */
  setupDrag(titleBar) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;
    
    titleBar.addEventListener('mousedown', (e) => {
      if (this.isMaximized) return; // 最大化時はドラッグ無効
      
      isDragging = true;
      const rect = this.boardElement.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      
      this.boardElement.style.cursor = 'move';
      e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      // ドラッグ距離が5px未満の場合は無視（クリックとドラッグを区別）
      if (Math.abs(deltaX) < 5 && Math.abs(deltaY) < 5) return;
      
      const newLeft = startLeft + deltaX;
      const newTop = startTop + deltaY;
      
      this.boardElement.style.left = `${newLeft}px`;
      this.boardElement.style.top = `${newTop}px`;
      this.boardElement.style.transform = 'none';
      // 幅は変更しない（ドラッグ時は位置のみ変更）
    });
    
    document.addEventListener('mouseup', (e) => {
      if (isDragging) {
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        isDragging = false;
        this.boardElement.style.cursor = '';
        
        // クリックのみ（ドラッグしていない）場合は何もしない
        if (Math.abs(deltaX) < 5 && Math.abs(deltaY) < 5) {
          // クリックのみの場合は、フォローボタンなどのクリックイベントを妨げない
          return;
        }
      }
    });
  }
  
  /**
   * リサイズハンドルの設定
   */
  setupResizeHandle(handle) {
    let isResizing = false;
    let startX, startY, startWidth, startHeight;
    
    handle.addEventListener('mousedown', (e) => {
      if (this.isMaximized) return; // 最大化時はリサイズ無効
      
      isResizing = true;
      const rect = this.boardElement.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startWidth = rect.width;
      startHeight = rect.height;
      
      e.preventDefault();
      e.stopPropagation();
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      const newWidth = Math.max(400, startWidth + deltaX); // 最小幅400px
      const newHeight = Math.max(300, startHeight + deltaY); // 最小高さ300px
      
      this.boardElement.style.width = `${newWidth}px`;
      this.boardElement.style.height = `${newHeight}px`;
      this.boardElement.style.maxWidth = 'none';
      this.boardElement.style.maxHeight = 'none';
    });
    
    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
      }
    });
  }
  
  /**
   * 最大化の切り替え
   */
  toggleMaximize() {
    this.isMaximized = !this.isMaximized;
    this.updateBoardStyle();
    
    // 最大化ボタンの表示を更新
    const maximizeBtn = this.boardElement.querySelector('.maximize-btn');
    if (maximizeBtn) {
      maximizeBtn.textContent = this.isMaximized ? '❐' : '□';
      maximizeBtn.title = this.isMaximized ? '元に戻す' : '最大化';
    }
    
    console.log('[NurikabeGhost] 最大化状態:', this.isMaximized);
  }
  
  /**
   * 掲示板をリロード
   */
  async reloadBoard() {
    console.log('[NurikabeGhost] 掲示板をリロード');
    
    const commentsList = this.boardElement.querySelector('.nurikabe-board-comments-list');
    if (!commentsList) return;
    
    // レスがないことが確認済みの場合は即座に表示
    if (this.hasNoComments) {
      console.log('[NurikabeGhost] レスがないことが確認済み、即座に表示');
      commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: #666;">${t('noComments')}</div>`;
      this.setCommentCount(0);
      return;
    }
    
    // キャッシュから表示（準備ができたレスから順次表示）
    const cachedComments = Array.from(this.commentCache.values())
      .filter(c => !c.isDeleted)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    if (cachedComments.length > 0) {
      console.log('[NurikabeGhost] キャッシュから表示:', cachedComments.length, '件');
      this.displayComments(cachedComments);
      // キャッシュがある場合は、バックグラウンドで新着をチェック（非同期）
      this.checkNewCommentsInBackground().catch(error => {
        console.warn('[NurikabeGhost] バックグラウンド新着チェックエラー:', error);
      });
      return; // キャッシュがある場合はサーバー問い合わせをスキップ
    }
    
    // キャッシュがない場合のみサーバーに問い合わせ
    commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: #666;">${t('loading')}</div>`;
    
    try {
      // サーバーからコメントを取得
      // URLを正規化（クエリパラメータを除去）
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      if (!window.NurikabeAPI || !window.NurikabeAPI.getComments) {
        throw new Error('API functions not loaded');
      }
      
      // 全件取得
      console.log('[NurikabeGhost] キャッシュなし、サーバーから全件取得');
      const result = await window.NurikabeAPI.getComments(pageUrl, 1, 1000);
      const serverComments = result.comments || [];
      
      if (serverComments.length === 0) {
        // レスがない場合
        console.log('[NurikabeGhost] レスがありません');
        this.hasNoComments = true;
        commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: #666;">${t('noComments')}</div>`;
        this.setCommentCount(0);
        return;
      }
      
      // コメントをキャッシュに保存
      serverComments.forEach(comment => {
        this.commentCache.set(comment.id, comment);
      });
      
      // キャッシュを永続化
      this.saveCommentCache();
      
      // コメントを表示
      this.displayComments(serverComments);
      this.setCommentCount(serverComments.length);
      this.hasNoComments = false;
      
      // 未読コメントをチェック（非同期）
      this.checkUnreadComments().catch(error => {
        console.warn('[NurikabeGhost] 未読コメントチェックエラー:', error);
      });
      
      console.log('[NurikabeGhost] リロード完了, コメント数:', serverComments.length);
    } catch (error) {
      console.error('[NurikabeGhost] リロードエラー:', error);
      if (cachedComments.length === 0) {
        commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: #ff0000;">${t('error', { error: error.message })}</div>`;
      }
    }
  }
  
  /**
   * コメントを表示（ページネーション対応）
   */
  displayComments(comments) {
    const commentsList = this.boardElement.querySelector('.nurikabe-board-comments-list');
    if (!commentsList) return;
    
    // レス番を付ける（全コメントに対して）
    this.assignCommentNumbers(comments);
    console.log('[NurikabeGhost] レス番を付与完了, maxCommentNumber:', this.maxCommentNumber, 'commentNumbers:', Array.from(this.commentNumbers.entries()).slice(0, 5));
    
    // キャッシュを更新
    let cacheChanged = false;
    comments.forEach(comment => {
      const existing = this.commentCache.get(comment.id);
      if (!existing || JSON.stringify(existing) !== JSON.stringify(comment)) {
        this.commentCache.set(comment.id, comment);
        cacheChanged = true;
      }
    });
    
    // キャッシュを永続化（変更があった場合のみ）
    if (cacheChanged) {
      this.cacheTimestamp = Date.now();
      this.saveCommentCache();
    }
    
    if (comments.length === 0) {
      commentsList.innerHTML = `
        <div style="
          text-align: center; 
          padding: 40px 20px; 
          color: #999;
          font-size: 14px;
        ">
          ${t('noComments')}<br>
          <span style="font-size: 12px; color: #ccc;">${t('noCommentsHint')}</span>
        </div>
      `;
      return;
    }
    
    // ページネーション処理
    let displayComments = comments;
    if (!this.showAll && comments.length > this.commentsPerPage) {
      const start = (this.currentPage - 1) * this.commentsPerPage;
      const end = start + this.commentsPerPage;
      displayComments = comments.slice(start, end);
    }
    
    // コメント要素を作成（インラインイベントハンドラーを避けるため、DOM操作で作成）
    commentsList.innerHTML = '';
    
    displayComments.forEach((comment, index) => {
      const date = new Date(comment.createdAt).toLocaleString('ja-JP');
      // ハンドルネームとトリップコードを組み合わせ
      let author = comment.displayName || '匿名';
      if (comment.tripCode) {
        author = `${author}#${comment.tripCode}`;
      }
      
      // コメント要素を作成
      const commentDiv = document.createElement('div');
      commentDiv.dataset.commentId = comment.id;
      const isDark = this.theme === 'dark';
      
      // デバッグログ（最初のコメントのみ）
      if (index === 0) {
        console.log('[NurikabeGhost] displayComments - テーマ:', this.theme, 'isDark:', isDark);
      }
      
      // テーマに応じた色を設定
      const bgColor = isDark 
        ? (index % 2 === 0 ? '#2d2d2d' : '#252525')
        : (index % 2 === 0 ? '#ffffff' : '#f9f9f9');
      const textColor = isDark ? '#f5f5f5' : '#333333';
      const borderColor = isDark ? '#444444' : '#e0e0e0';
      const hoverBgColor = isDark ? '#3a3a3a' : '#f0f7ff';
      const metaColor = isDark ? '#cccccc' : '#666666';
      const authorColor = isDark ? '#e8e8e8' : '#333333';
      const dateColor = isDark ? '#bbbbbb' : '#999999';
      const contentColor = isDark ? '#f5f5f5' : '#333333';
      
      commentDiv.style.cssText = `
        padding: 12px;
        border-bottom: 1px solid ${borderColor};
        background: ${bgColor} !important;
        transition: background 0.2s;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
        font-size: 14px !important;
        color: ${textColor} !important;
        line-height: 1.6 !important;
      `;
      commentDiv.dataset.bgColor = bgColor;
      
      // ホバー効果をaddEventListenerで設定（CSP準拠）
      commentDiv.addEventListener('mouseenter', () => {
        commentDiv.style.setProperty('background', hoverBgColor, 'important');
      });
      commentDiv.addEventListener('mouseleave', () => {
        commentDiv.style.setProperty('background', bgColor, 'important');
      });
      
      // メタ情報
      const metaDiv = document.createElement('div');
      metaDiv.className = 'comment-meta';
      metaDiv.style.cssText = `
        display: flex;
        align-items: center;
        margin-bottom: 6px;
        font-size: 12px !important;
        color: ${metaColor} !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
      `;
      
      // レス番を表示
      const resNumber = this.commentNumbers.get(comment.id) || 0;
      if (resNumber > 0) {
        const resNumberSpan = document.createElement('span');
        const resNumberColor = isDark ? '#66aaff' : '#0066cc';
        resNumberSpan.style.cssText = `
          font-weight: bold;
          color: ${resNumberColor} !important;
          margin-right: 8px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        `;
        resNumberSpan.textContent = `${resNumber}:`;
        metaDiv.appendChild(resNumberSpan);
      }
      
      const authorSpan = document.createElement('span');
      authorSpan.style.cssText = `font-weight: bold !important; color: ${authorColor} !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;`;
      authorSpan.textContent = this.escapeHtml(author);
      metaDiv.appendChild(authorSpan);
      
      // ホストバッジ
      if (comment.isHost) {
        const hostBadge = document.createElement('span');
        hostBadge.style.cssText = 'background: #ff8800 !important; color: white !important; padding: 2px 6px !important; border-radius: 3px !important; font-size: 10px !important; margin-left: 6px !important; font-weight: bold !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;';
        hostBadge.textContent = 'ホスト';
        metaDiv.appendChild(hostBadge);
      }
      
      const dateSpan = document.createElement('span');
      dateSpan.style.cssText = `margin-left: auto !important; color: ${dateColor} !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;`;
      dateSpan.textContent = date;
      metaDiv.appendChild(dateSpan);
      
      commentDiv.appendChild(metaDiv);
      
      // コメント内容（>>N形式を処理）
      const contentDiv = document.createElement('div');
      contentDiv.className = 'comment-content';
      contentDiv.style.cssText = `
        color: ${contentColor} !important;
        white-space: pre-wrap;
        word-wrap: break-word;
        line-height: 1.6 !important;
        font-size: 14px !important;
        margin-bottom: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
      `;
      // >>N形式を処理してリンク化
      const processedContent = this.processResReferences(comment.content);
      console.log('[NurikabeGhost] コメント内容:', comment.content, '処理後:', processedContent);
      contentDiv.innerHTML = processedContent;
      
      // >>N参照にマウスオーバーイベントを追加
      const resRefs = contentDiv.querySelectorAll('.res-reference');
      console.log('[NurikabeGhost] レス参照要素数:', resRefs.length, 'コメントID:', comment.id);
      resRefs.forEach(ref => {
        const resNumber = parseInt(ref.dataset.resNumber);
        console.log('[NurikabeGhost] レス参照要素を検出, resNumber:', resNumber, 'maxCommentNumber:', this.maxCommentNumber);
        
        ref.addEventListener('mouseenter', (e) => {
          console.log('[NurikabeGhost] レス参照にマウスオーバー, resNumber:', resNumber);
          this.updateMousePosition(e);
          const popup = this.popupWindows.get(resNumber);
          if (popup) {
            // 既存のタイマーをクリア
            if (popup.dataset.closeTimer) {
              clearTimeout(popup.dataset.closeTimer);
              popup.dataset.closeTimer = null;
            }
          } else {
            // ポップアップを表示
            const newPopup = this.createResPopup(resNumber);
            if (newPopup) {
              console.log('[NurikabeGhost] ポップアップを作成, resNumber:', resNumber);
              newPopup.style.left = `${e.clientX + 10}px`;
              newPopup.style.top = `${e.clientY + 10}px`;
            } else {
              console.warn('[NurikabeGhost] ポップアップの作成に失敗, resNumber:', resNumber);
            }
          }
        });
        ref.addEventListener('mouseleave', (e) => {
          this.updateMousePosition(e);
          const resNumber = parseInt(ref.dataset.resNumber);
          const popup = this.popupWindows.get(resNumber);
          if (popup) {
            // マウスが子窓（孫窓含む）に移動したかチェック
            const relatedTarget = e.relatedTarget;
            if (relatedTarget) {
              let currentElement = relatedTarget;
              while (currentElement && currentElement !== document.body) {
                if (currentElement.classList && currentElement.classList.contains('res-popup')) {
                  // 子窓のいずれかに移動した
                  return;
                }
                currentElement = currentElement.parentElement;
              }
            }
            
            // 既存のタイマーをクリア
            if (popup.dataset.closeTimer) {
              clearTimeout(popup.dataset.closeTimer);
              popup.dataset.closeTimer = null;
            }
            // 0.5秒後に閉じるタイマーを設定
            popup.dataset.closeTimer = setTimeout(() => {
              // 子窓が存在する場合は閉じない（孫窓も含む）
              if (!this.hasChildPopups(popup)) {
                this.closeResPopup(popup);
              }
            }, 500);
          }
        });
        ref.addEventListener('click', (e) => {
          this.updateMousePosition(e);
          e.stopPropagation();
          const resNumber = parseInt(ref.dataset.resNumber);
          // クリックで該当レスまでスクロール
          this.scrollToResNumber(resNumber);
        });
      });
      
      commentDiv.appendChild(contentDiv);
      
      commentsList.appendChild(commentDiv);
    });
    
    // ページネーションUIを追加
    if (!this.showAll && comments.length > this.commentsPerPage) {
      const totalPages = Math.min(Math.ceil(comments.length / this.commentsPerPage), this.maxPages);
      const paginationDiv = document.createElement('div');
      paginationDiv.style.cssText = `
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin-top: 16px;
        padding-top: 16px;
        border-top: 1px solid #e0e0e0;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      `;
      
      // 前へボタン
      const prevButton = document.createElement('button');
      prevButton.textContent = '前へ';
      prevButton.disabled = this.currentPage === 1;
      prevButton.style.cssText = `
        padding: 6px 12px;
        border: 1px solid #ccc;
        border-radius: 4px;
        background: white;
        cursor: ${this.currentPage === 1 ? 'not-allowed' : 'pointer'};
        font-size: 14px;
        color: ${this.currentPage === 1 ? '#999' : '#666'};
      `;
      prevButton.addEventListener('click', () => {
        if (this.currentPage > 1) {
          this.currentPage--;
          this.displayComments(comments);
        }
      });
      paginationDiv.appendChild(prevButton);
      
      // ページ番号表示
      const pageInfo = document.createElement('span');
      pageInfo.textContent = `${this.currentPage} / ${totalPages}${t('page')}`;
      pageInfo.style.cssText = 'font-size: 14px; color: #666;';
      paginationDiv.appendChild(pageInfo);
      
      // 次へボタン
      const nextButton = document.createElement('button');
      nextButton.textContent = t('next');
      nextButton.disabled = this.currentPage >= totalPages;
      nextButton.style.cssText = `
        padding: 6px 12px;
        border: 1px solid #ccc;
        border-radius: 4px;
        background: white;
        cursor: ${this.currentPage >= totalPages ? 'not-allowed' : 'pointer'};
        font-size: 14px;
        color: ${this.currentPage >= totalPages ? '#999' : '#666'};
      `;
      nextButton.addEventListener('click', () => {
        if (this.currentPage < totalPages) {
          this.currentPage++;
          this.displayComments(comments);
        }
      });
      paginationDiv.appendChild(nextButton);
      
      // 全部表示ボタン
      const showAllButton = document.createElement('button');
      showAllButton.textContent = '全部表示';
      showAllButton.style.cssText = `
        padding: 6px 12px;
        border: 1px solid #0066cc;
        border-radius: 4px;
        background: #0066cc;
        cursor: pointer;
        font-size: 14px;
        color: white;
        margin-left: 16px;
      `;
      showAllButton.addEventListener('click', () => {
        this.showAll = true;
        this.displayComments(comments);
      });
      paginationDiv.appendChild(showAllButton);
      
      commentsList.appendChild(paginationDiv);
    } else if (this.showAll) {
      // 全部表示中は「ページ表示に戻す」ボタンを表示
      const backToPageButton = document.createElement('button');
      backToPageButton.textContent = t('backToPage');
      backToPageButton.style.cssText = `
        padding: 6px 12px;
        border: 1px solid #0066cc;
        border-radius: 4px;
        background: #0066cc;
        cursor: pointer;
        font-size: 14px;
        color: white;
        margin-top: 16px;
        display: block;
        margin-left: auto;
        margin-right: auto;
      `;
      backToPageButton.addEventListener('click', () => {
        this.showAll = false;
        this.currentPage = 1;
        this.displayComments(comments);
      });
      commentsList.appendChild(backToPageButton);
    }
  }
  
  /**
   * マウス位置を記録（>>Nポップアップ用）
   */
  updateMousePosition(e) {
    this.currentMouseX = e.clientX;
    this.currentMouseY = e.clientY;
  }
  
  /**
   * 掲示板のフォロー/アンフォローを切り替え
   */
  async toggleBoardFollow(pageUrl) {
    // 重複クリックを防ぐ
    if (this._isTogglingFollow) {
      console.log('[NurikabeGhost] フォロー切り替え処理中、重複クリックを無視');
      return;
    }
    
    this._isTogglingFollow = true;
    
    try {
      const pageTitle = document.title;
      const faviconUrl = this.getFaviconUrl();
      
      // ボタンを無効化（ローディング状態）
      const button = this.boardElement?.querySelector(`.board-follow-btn[data-page-url="${pageUrl}"]`);
      if (button) {
        button.disabled = true;
        button.style.opacity = '0.5';
        button.style.cursor = 'wait';
      }
      
      // 現在のフォロー状態を確認
      const isFollowing = await this.checkBoardFollowStatus(pageUrl);
      console.log('[NurikabeGhost] 現在のフォロー状態:', isFollowing);
      
      if (isFollowing) {
        // アンフォロー
        await this.unfollowBoard(pageUrl);
        this.updateFollowButton(pageUrl, false);
      } else {
        // フォロー
        await this.followBoard(pageUrl, pageTitle, faviconUrl);
        this.updateFollowButton(pageUrl, true);
      }
    } catch (error) {
      console.error('[NurikabeGhost] フォロー切り替えエラー:', error);
      alert('フォローの切り替えに失敗しました: ' + error.message);
      // エラー時は状態を再確認
      const isFollowing = await this.checkBoardFollowStatus(pageUrl);
      this.updateFollowButton(pageUrl, isFollowing);
    } finally {
      this._isTogglingFollow = false;
      
      // ボタンを再有効化
      const button = this.boardElement?.querySelector(`.board-follow-btn[data-page-url="${pageUrl}"]`);
      if (button) {
        button.disabled = false;
        button.style.opacity = '1';
        button.style.cursor = 'pointer';
      }
    }
  }
  
  /**
   * ファビコンURLを取得
   */
  getFaviconUrl() {
    const link = document.querySelector('link[rel="icon"]') || 
                 document.querySelector('link[rel="shortcut icon"]') ||
                 document.querySelector('link[rel="apple-touch-icon"]');
    if (link) {
      const href = link.getAttribute('href');
      if (href.startsWith('http')) {
        return href;
      } else {
        return new URL(href, window.location.origin).href;
      }
    }
    // フォールバック: Google Favicon API
    return `https://www.google.com/s2/favicons?domain=${new URL(window.location.href).hostname}&sz=32`;
  }
  
  /**
   * フォロー状態を確認（クライアント側ストレージから）
   */
  async checkBoardFollowStatus(pageUrl) {
    try {
      if (!window.NurikabeAPI || !window.NurikabeAPI.checkBoardFollowLocal) {
        return false;
      }
      const isFollowing = await window.NurikabeAPI.checkBoardFollowLocal(pageUrl);
      return isFollowing;
    } catch (error) {
      console.error('[NurikabeGhost] フォロー状態確認エラー:', error);
      return false;
    }
  }
  
  /**
   * 掲示板をフォロー（クライアント側ストレージに保存）
   */
  async followBoard(pageUrl, pageTitle, faviconUrl) {
    try {
      if (!window.NurikabeAPI || !window.NurikabeAPI.followBoardLocal) {
        throw new Error('API functions not loaded');
      }
      await window.NurikabeAPI.followBoardLocal(pageUrl, pageTitle, faviconUrl);
      console.log('[NurikabeGhost] フォロー成功（ローカルストレージに保存）:', pageUrl);
    } catch (error) {
      console.error('[NurikabeGhost] フォローエラー:', error);
      throw error;
    }
  }
  
  /**
   * 掲示板のフォローを解除（クライアント側ストレージから削除）
   */
  async unfollowBoard(pageUrl) {
    try {
      if (!window.NurikabeAPI || !window.NurikabeAPI.unfollowBoardLocal) {
        throw new Error('API functions not loaded');
      }
      await window.NurikabeAPI.unfollowBoardLocal(pageUrl);
      console.log('[NurikabeGhost] アンフォロー成功（ローカルストレージから削除）:', pageUrl);
    } catch (error) {
      console.error('[NurikabeGhost] アンフォローエラー:', error);
      throw error;
    }
  }
  
  /**
   * フォローボタンの表示を更新
   */
  updateFollowButton(pageUrl, isFollowing) {
    const button = this.boardElement?.querySelector(`.board-follow-btn[data-page-url="${pageUrl}"]`);
    if (!button) {
      // タイトルバーがまだ作成されていない場合は、後で更新
      return;
    }
    
    const icon = button.querySelector('.follow-icon');
    if (icon) {
      if (isFollowing) {
        icon.textContent = '⭐';
        icon.style.color = '#ffd700';
        button.title = 'フォロー中（クリックで解除）';
      } else {
        icon.textContent = '☆';
        icon.style.color = '#999';
        button.title = 'フォロー（クリックで追加）';
      }
    }
    
    // ボタンの状態をリセット
    button.disabled = false;
    button.style.opacity = '1';
    button.style.cursor = 'pointer';
  }
  
  /**
   * フィルターを切り替え
   */
  /**
   * フィルター機能は削除（返信機能を削除したため）
   */
  
  /**
   * ユーザーページをポップアップで表示
   */
  handleUserClick(userId) {
    console.log('[NurikabeGhost] ユーザーページをポップアップ表示, userId:', userId);
    
    // 既存のポップアップがあれば閉じる
    const existingPopup = document.getElementById('nurikabe-user-popup');
    if (existingPopup) {
      existingPopup.remove();
    }
    
    // 公式掲示板のURL
    const baseUrl = 'https://ogiharadevelopment.net';
    const userPageUrl = `${baseUrl}/users/${userId}`;
    
    // ポップアップオーバーレイを作成
    const overlay = document.createElement('div');
    overlay.id = 'nurikabe-user-popup';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      z-index: 2147483646;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    // ポップアップコンテナを作成
    const popupContainer = document.createElement('div');
    popupContainer.style.cssText = `
      position: relative;
      width: 80%;
      max-width: 800px;
      max-height: 80vh;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    `;
    
    // ヘッダー（閉じるボタン付き）
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      border-bottom: 1px solid #e0e0e0;
      background: #f9f9f9;
    `;
    
    const title = document.createElement('h3');
    title.textContent = 'ユーザー情報';
    title.style.cssText = 'margin: 0; font-size: 16px; color: #333;';
    header.appendChild(title);
    
    const closeButton = document.createElement('button');
    closeButton.textContent = '×';
    closeButton.style.cssText = `
      background: none;
      border: none;
      font-size: 24px;
      color: #666;
      cursor: pointer;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      transition: background 0.2s;
    `;
    closeButton.addEventListener('click', () => {
      overlay.remove();
    });
    closeButton.addEventListener('mouseenter', () => {
      closeButton.style.background = '#e0e0e0';
    });
    closeButton.addEventListener('mouseleave', () => {
      closeButton.style.background = 'transparent';
    });
    header.appendChild(closeButton);
    
    popupContainer.appendChild(header);
    
    // iframeでユーザーページを表示
    const iframe = document.createElement('iframe');
    iframe.src = userPageUrl;
    iframe.style.cssText = `
      width: 100%;
      flex: 1;
      border: none;
      min-height: 400px;
    `;
    iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-popups');
    popupContainer.appendChild(iframe);
    
    overlay.appendChild(popupContainer);
    
    // オーバーレイクリックで閉じる
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.remove();
      }
    });
    
    // ESCキーで閉じる
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        overlay.remove();
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);
    
    // DOMに追加
    document.body.appendChild(overlay);
  }
  
  /**
   * 大本を表示
   */
  handleShowRoot(commentId) {
    console.log('[NurikabeGhost] 大本を表示, commentId:', commentId);
    // TODO: 大本までのツリーを取得してポップアップ表示
    alert(t('showRootTestMessage'));
  }
  
  /**
   * HTMLエスケープ
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
  
  /**
   * トースト通知を表示
   */
  showToast(message, type = 'info', duration = 3000) {
    // 既存のトーストがあれば削除
    const existingToast = document.getElementById('nurikabe-toast');
    if (existingToast) {
      existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.id = 'nurikabe-toast';
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      z-index: 2147483647;
      font-size: 14px;
      font-weight: 500;
      max-width: 300px;
      word-wrap: break-word;
      animation: slideInRight 0.3s ease-out;
    `;
    toast.textContent = message;
    
    // アニメーション用のスタイルを追加
    if (!document.getElementById('nurikabe-toast-style')) {
      const style = document.createElement('style');
      style.id = 'nurikabe-toast-style';
      style.textContent = `
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOutRight {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // 指定時間後に自動的に削除
    setTimeout(() => {
      toast.style.animation = 'slideOutRight 0.3s ease-out';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.remove();
        }
      }, 300);
    }, duration);
  }
  
  /**
   * コメントを投稿
   */
  async handlePostComment(content) {
    if (!content || content.trim().length === 0) {
      alert(t('commentRequired'));
      return;
    }
    
    if (content.length > 256) {
      alert(t('commentTooLong'));
      return;
    }
    
    // 投稿中の通知を表示（投稿完了まで表示）
    this.showToast(t('posting') || '投稿中...', 'info', 0);
    
    try {
      console.log('[NurikabeGhost] コメント投稿開始');
      // URLを正規化（クエリパラメータを除去）
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      if (!window.NurikabeAPI || !window.NurikabeAPI.postComment) {
        throw new Error('API functions not loaded');
      }
      
      // 設定からハンドルネームとトリップパスワードを取得
      let displayName = null;
      let isAnonymous = true;
      let tripPassword = null;
      
      try {
        // chrome.storage.localから設定を取得
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          const settings = await new Promise((resolve) => {
            chrome.storage.local.get(['handleName', 'isAnonymous', 'tripPassword'], (result) => {
              resolve(result);
            });
          });
          
          displayName = settings.handleName || null;
          isAnonymous = settings.isAnonymous || false;
          tripPassword = settings.tripPassword || null;
        }
      } catch (error) {
        console.error('[NurikabeGhost] 設定取得エラー:', error);
      }
      
      // 返信機能を削除したため、parentCommentIdは常にnull
      await window.NurikabeAPI.postComment(pageUrl, content, displayName, isAnonymous, tripPassword, null);
      
      console.log('[NurikabeGhost] コメント投稿成功');
      
      // 履歴に追加（クライアント側ストレージに保存）
      try {
        if (window.NurikabeAPI && window.NurikabeAPI.addCommentedPageLocal) {
          const pageTitle = document.title || 'タイトル不明';
          await window.NurikabeAPI.addCommentedPageLocal(pageUrl, pageTitle);
          console.log('[NurikabeGhost] 履歴に追加完了:', pageUrl);
        }
      } catch (error) {
        console.error('[NurikabeGhost] 履歴保存エラー:', error);
        // 履歴保存エラーは通知しない（投稿は成功しているため）
      }
      
      // 投稿中のトーストを削除
      const postingToast = document.getElementById('nurikabe-toast');
      if (postingToast) {
        postingToast.remove();
      }
      
      // 成功通知を表示
      this.showToast(t('postSuccess') || '投稿しました', 'success');
      
      // コメントを再取得して表示（reloadBoard内でコメント数を更新するため、こちらで再度更新は不要）
      await this.reloadBoard();
    } catch (error) {
      console.error('[NurikabeGhost] コメント投稿エラー:', error);
      
      // 投稿中のトーストを削除
      const postingToast = document.getElementById('nurikabe-toast');
      if (postingToast) {
        postingToast.remove();
      }
      
      // エラー通知を表示
      this.showToast(t('postFailed', { error: error.message }) || `投稿に失敗しました: ${error.message}`, 'error');
    }
  }
  
  /**
   * 状態の更新
   */
  updateState(newState) {
    if (this.currentState === newState) return;
    
    this.currentState = newState;
    
    // クラス名を更新
    this.ghostElement.className = `nurikabe-ghost state-${newState}`;
  }
  
  /**
   * データから状態を取得
   */
  getStateFromData() {
    if (this.unreadCount > 0) {
      return 'has-unread';
    } else if (this.hasComments()) {
      return 'has-comments';
    } else {
      return 'normal';
    }
  }
  
  /**
   * コメントがあるかチェック
   */
  hasComments() {
    // コメント数を保持するプロパティから判定
    return this.commentCount > 0;
  }
  
  /**
   * コメント数を保存
   */
  setCommentCount(count) {
    this.commentCount = count || 0;
    // 状態を更新
    const newState = this.getStateFromData();
    if (this.currentState !== 'hover') {
      this.updateState(newState);
    }
  }
  
  /**
   * 未読コメント数の更新
   */
  updateUnreadCount(count) {
    this.unreadCount = count;
    
    // 状態を更新
    const newState = this.getStateFromData();
    this.updateState(newState);
    
    // 未読がある場合は通知を表示
    if (count > 0) {
      this.showNotification();
    }
  }
  
  /**
   * 通知を表示
   */
  showNotification() {
    if (!this.notificationElement) return;
    
    this.notificationElement.classList.remove('hidden');
    this.notificationElement.textContent = t('unreadCommentsCount', { count: this.unreadCount });
    
    // 3秒後に自動で非表示
    setTimeout(() => {
      this.hideNotification();
    }, 3000);
  }
  
  /**
   * 通知を非表示
   */
  hideNotification() {
    if (!this.notificationElement) return;
    
    this.notificationElement.classList.add('hidden');
  }
  
  /**
   * 状態をストレージに保存
   */
  saveState() {
    // URLを正規化（クエリパラメータを除去）
    const urlObj = new URL(window.location.href);
    const pageUrl = urlObj.origin + urlObj.pathname;
    chrome.storage.local.set({
      [`board_state_${pageUrl}`]: {
        isVisible: this.isBoardVisible,
        lastUpdated: Date.now()
      }
    });
  }
  
  /**
   * ストレージから状態を読み込み
   */
  async loadState() {
    // URLを正規化（クエリパラメータを除去）
    const urlObj = new URL(window.location.href);
    const pageUrl = urlObj.origin + urlObj.pathname;
    chrome.storage.local.get([`board_state_${pageUrl}`, `comment_cache_${pageUrl}`, `cache_timestamp_${pageUrl}`], (result) => {
      const state = result[`board_state_${pageUrl}`];
      // 拡張機能がオンになっている時は、ユーザーが明示的にホイールスクロールするまで待機
      // ストレージから読み込んだ状態は無視し、常に非表示から開始
      this.isBoardVisible = false;
      console.log('[NurikabeGhost] loadState() - 掲示板は非表示状態で開始（ユーザー操作待ち）');
      
      // キャッシュを復元
      const cachedComments = result[`comment_cache_${pageUrl}`];
      if (cachedComments && Array.isArray(cachedComments)) {
        this.commentCache.clear();
        cachedComments.forEach(comment => {
          this.commentCache.set(comment.id, comment);
        });
        this.cacheTimestamp = result[`cache_timestamp_${pageUrl}`] || null;
        console.log('[NurikabeGhost] キャッシュを復元:', cachedComments.length, '件');
      }
    });
    
    // 未読コメント数を読み込み
    this.loadUnreadCount();
    
    // 初期状態でコメントの有無をチェック（非同期）
    this.checkInitialComments().catch(error => {
      console.error('[NurikabeGhost] 初期コメントチェックエラー:', error);
    });
  }
  
  /**
   * 初期状態でコメントの有無をチェック
   * キャッシュを優先的に使用し、レスがなければサーバー問い合わせをスキップ
   */
  async checkInitialComments() {
    try {
      // URLを正規化（クエリパラメータを除去）
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      
      // まずキャッシュをチェック
      const cachedComments = Array.from(this.commentCache.values())
        .filter(c => !c.isDeleted)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      if (cachedComments.length > 0) {
        // キャッシュにコメントがある場合
        console.log('[NurikabeGhost] キャッシュからコメントを確認:', cachedComments.length, '件');
        this.setCommentCount(cachedComments.length);
        this.hasNoComments = false;
        
        // 新着コメントをチェック（非同期、バックグラウンドで実行）
        this.checkNewCommentsInBackground().catch(error => {
          console.warn('[NurikabeGhost] バックグラウンド新着チェックエラー:', error);
        });
        
        // 未読コメントをチェック（非同期）
        this.checkUnreadComments().catch(error => {
          console.warn('[NurikabeGhost] 未読コメントチェックエラー:', error);
        });
        
        return; // キャッシュがある場合はサーバー問い合わせをスキップ
      }
      
      // キャッシュがない場合のみサーバーに問い合わせ（1件だけ取得して負荷を抑える）
      if (!window.NurikabeAPI || !window.NurikabeAPI.getComments) {
        return; // APIが読み込まれていない場合はスキップ
      }
      
      const result = await window.NurikabeAPI.getComments(pageUrl, 1, 1);
      const comments = result.comments || [];
      this.setCommentCount(comments.length);
      console.log('[NurikabeGhost] 初期コメントチェック完了, コメント数:', comments.length);
      
      if (comments.length === 0) {
        // レスがない場合
        console.log('[NurikabeGhost] レスがありません（初期チェック）');
        this.hasNoComments = true;
        // レスがないことが確認できたので、掲示板を開く前に準備完了
        return;
      }
      
      // コメントが1件以上ある場合は、全件取得してキャッシュに保存（掲示板を開く前に準備）
      console.log('[NurikabeGhost] コメントあり、全件取得してキャッシュに保存（非同期）');
      this.hasNoComments = false;
      this.loadAllCommentsToCache().catch(error => {
        console.warn('[NurikabeGhost] 全件取得エラー:', error);
      });
      
      // 未読コメントをチェック（非同期）
      this.checkUnreadComments().catch(error => {
        console.warn('[NurikabeGhost] 未読コメントチェックエラー:', error);
      });
    } catch (error) {
      console.warn('[NurikabeGhost] 初期コメントチェック失敗（正常な動作）:', error.message);
      // エラーは無視（サーバーが起動していない場合など）
      this.setCommentCount(0);
      this.hasNoComments = false; // エラーの場合は不明として扱う
    }
  }
  
  /**
   * 全コメントを取得してキャッシュに保存（掲示板を開く前に準備）
   */
  async loadAllCommentsToCache() {
    try {
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      
      if (!window.NurikabeAPI || !window.NurikabeAPI.getComments) {
        return;
      }
      
      const result = await window.NurikabeAPI.getComments(pageUrl, 1, 1000);
      const comments = result.comments || [];
      
      // キャッシュに保存
      comments.forEach(comment => {
        this.commentCache.set(comment.id, comment);
      });
      
      // キャッシュを永続化
      this.saveCommentCache();
      
      console.log('[NurikabeGhost] 全コメントをキャッシュに保存完了:', comments.length, '件');
    } catch (error) {
      console.error('[NurikabeGhost] 全コメント取得エラー:', error);
    }
  }
  
  /**
   * バックグラウンドで新着コメントをチェック（キャッシュがある場合）
   */
  async checkNewCommentsInBackground() {
    try {
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      
      if (!window.NurikabeAPI || !window.NurikabeAPI.getCommentsSince) {
        return;
      }
      
      const cachedComments = Array.from(this.commentCache.values())
        .filter(c => !c.isDeleted)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      if (cachedComments.length === 0) {
        return;
      }
      
      // 最新のコメントIDを取得
      const latestCommentId = cachedComments[0].id;
      
      // 差分取得
      const result = await window.NurikabeAPI.getCommentsSince(pageUrl, latestCommentId, 1000);
      const newComments = result.comments || [];
      
      if (newComments.length > 0) {
        console.log('[NurikabeGhost] バックグラウンドで新着コメントを検出:', newComments.length, '件');
        // 新着コメントをキャッシュに追加
        newComments.forEach(comment => {
          this.commentCache.set(comment.id, comment);
        });
        // キャッシュを永続化
        this.saveCommentCache();
        // コメント数を更新
        const allComments = Array.from(this.commentCache.values())
          .filter(c => !c.isDeleted);
        this.setCommentCount(allComments.length);
        // 未読コメントをチェック
        this.checkUnreadComments().catch(error => {
          console.warn('[NurikabeGhost] 未読コメントチェックエラー:', error);
        });
      }
    } catch (error) {
      console.warn('[NurikabeGhost] バックグラウンド新着チェックエラー:', error);
    }
  }
  
  /**
   * 未読コメント数を読み込み
   */
  loadUnreadCount() {
    // URLを正規化（クエリパラメータを除去）
    const urlObj = new URL(window.location.href);
    const pageUrl = urlObj.origin + urlObj.pathname;
    chrome.storage.local.get([`unread_count_${pageUrl}`, `last_visited_comment_id_${pageUrl}`], (result) => {
      const count = result[`unread_count_${pageUrl}`] || 0;
      this.updateUnreadCount(count);
      // 未読コメントをチェック（非同期）
      this.checkUnreadComments().catch(error => {
        console.warn('[NurikabeGhost] 未読コメントチェックエラー:', error);
      });
    });
  }
  
  /**
   * 未読コメントをチェック
   */
  async checkUnreadComments() {
    try {
      // URLを正規化（クエリパラメータを除去）
      const urlObj = new URL(window.location.href);
      const pageUrl = urlObj.origin + urlObj.pathname;
      
      if (!window.NurikabeAPI || !window.NurikabeAPI.getComments) {
        return; // APIが読み込まれていない場合はスキップ
      }
      
      // 最後に閲覧したコメントIDを取得
      const result = await chrome.storage.local.get([`last_visited_comment_id_${pageUrl}`]);
      const lastVisitedCommentId = result[`last_visited_comment_id_${pageUrl}`];
      
      if (!lastVisitedCommentId) {
        // 初回訪問時：コメントの有無をチェック（1件だけ取得して負荷を抑える）
        try {
          const response = await window.NurikabeAPI.getComments(pageUrl, 1, 1);
          const comments = response.comments || [];
          if (comments.length > 0) {
            // コメントがあれば未読ありとして扱う
            this.updateUnreadCount(1); // 1件以上あることを示す（実際の数は不明）
            console.log('[NurikabeGhost] 初回訪問時、コメントあり → 未読ありとして表示');
          } else {
            // コメントがなければ未読なし
            this.updateUnreadCount(0);
            console.log('[NurikabeGhost] 初回訪問時、コメントなし → 未読なし');
          }
        } catch (error) {
          console.warn('[NurikabeGhost] 初回訪問時のコメントチェック失敗:', error);
          // エラー時は未読なしとして扱う
          this.updateUnreadCount(0);
        }
        return;
      }
      
      // 最後に閲覧したコメントIDより新しいコメントを取得
      if (window.NurikabeAPI.getCommentsSince) {
        const response = await window.NurikabeAPI.getCommentsSince(pageUrl, lastVisitedCommentId, 1000);
        const newComments = response.comments || [];
        const unreadCount = newComments.filter(c => !c.isDeleted).length;
        this.updateUnreadCount(unreadCount);
        console.log('[NurikabeGhost] 未読コメントチェック完了, 未読数:', unreadCount);
      } else {
        // getCommentsSinceがない場合は、全コメントを取得して比較
        const response = await window.NurikabeAPI.getComments(pageUrl, 1, 1000);
        const allComments = response.comments || [];
        
        // 最後に閲覧したコメントIDのインデックスを取得
        const lastVisitedIndex = allComments.findIndex(c => c.id === lastVisitedCommentId);
        
        if (lastVisitedIndex === -1) {
          // 最後に閲覧したコメントが見つからない場合は、全コメントを未読として扱う
          this.updateUnreadCount(allComments.filter(c => !c.isDeleted).length);
        } else {
          // 最後に閲覧したコメントより新しいコメントをカウント
          const unreadComments = allComments.slice(0, lastVisitedIndex).filter(c => !c.isDeleted);
          this.updateUnreadCount(unreadComments.length);
        }
        console.log('[NurikabeGhost] 未読コメントチェック完了, 未読数:', this.unreadCount);
      }
    } catch (error) {
      console.warn('[NurikabeGhost] 未読コメントチェック失敗:', error);
      // エラー時は未読なしとして扱う
      this.updateUnreadCount(0);
    }
  }
  
  /**
   * 最後に閲覧したコメントIDを保存
   */
  markBoardAsVisited() {
    // URLを正規化（クエリパラメータを除去）
    const urlObj = new URL(window.location.href);
    const pageUrl = urlObj.origin + urlObj.pathname;
    
    // 最新のコメントIDを取得（キャッシュから）
    const cachedComments = Array.from(this.commentCache.values())
      .filter(c => !c.isDeleted)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    if (cachedComments.length > 0) {
      const latestCommentId = cachedComments[0].id;
      chrome.storage.local.set({
        [`last_visited_comment_id_${pageUrl}`]: latestCommentId,
        [`unread_count_${pageUrl}`]: 0
      });
      this.updateUnreadCount(0);
      console.log('[NurikabeGhost] 掲示板を訪問済みとしてマーク, latestCommentId:', latestCommentId);
    }
  }
  
  /**
   * >>N形式を処理してリンク化
   */
  processResReferences(content) {
    // >>N形式を検出してリンク化
    // まず全体をエスケープしてから、エスケープ後の &gt;&gt;N を検出
    const escapedContent = this.escapeHtml(content);
    // エスケープ後の &gt;&gt;N を検出
    const resPattern = /&gt;&gt;(\d+)/g;
    
    // テーマに応じたレス参照の色を設定
    const isDark = this.theme === 'dark';
    const resRefColor = isDark ? '#66aaff' : '#0066cc';
    
    return escapedContent.replace(resPattern, (match, resNum) => {
      const resNumber = parseInt(resNum);
      // 1以上1000以下のレス番は常にリンク化（存在チェックはcreateResPopupで行う）
      if (resNumber > 0 && resNumber <= 1000) {
        return `<span class="res-reference" data-res-number="${resNumber}" style="color: ${resRefColor} !important; cursor: pointer; text-decoration: underline;">${match}</span>`;
      }
      return match;
    });
  }
  
  /**
   * レス番を付ける（最新から1000レス以内）
   */
  assignCommentNumbers(comments) {
    this.commentNumbers.clear();
    this.maxCommentNumber = 0;
    
    // コメントを新しい順にソート
    const sortedComments = [...comments].sort((a, b) => {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    
    // 最新1000レスにレス番を付ける
    const maxRes = Math.min(sortedComments.length, 1000);
    for (let i = 0; i < maxRes; i++) {
      const resNumber = maxRes - i; // 最新が最大番号
      this.commentNumbers.set(sortedComments[i].id, resNumber);
      this.maxCommentNumber = Math.max(this.maxCommentNumber, resNumber);
    }
  }
  
  /**
   * バックグラウンドでコメントを同期
   */
  async syncCommentsInBackground() {
    if (this.isSyncing) return;
    this.isSyncing = true;
    
    try {
      const pageUrl = window.location.href;
      
      // キャッシュがある場合は差分取得を試行
      const cachedComments = Array.from(this.commentCache.values())
        .filter(c => !c.isDeleted)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      let result;
      if (cachedComments.length > 0 && window.NurikabeAPI.getCommentsSince) {
        const latestCommentId = cachedComments[0].id;
        try {
          result = await window.NurikabeAPI.getCommentsSince(pageUrl, latestCommentId, 1000);
          const newComments = result.comments || [];
          if (newComments.length === 0) {
            // 新着がない場合は同期不要
            console.log('[NurikabeGhost] バックグラウンド同期: 新着なし');
            return;
          }
          // 新着コメントをキャッシュに追加
          newComments.forEach(comment => {
            this.commentCache.set(comment.id, comment);
          });
          // キャッシュを更新
          this.cacheTimestamp = Date.now();
          this.saveCommentCache();
          
          // 掲示板が表示されている場合は更新
          if (this.isBoardVisible) {
            await this.reloadBoard();
          }
          return;
        } catch (error) {
          console.warn('[NurikabeGhost] バックグラウンド同期: 差分取得失敗、全件取得にフォールバック:', error);
          result = await window.NurikabeAPI.getComments(pageUrl, 1, 1000);
        }
      } else {
        result = await window.NurikabeAPI.getComments(pageUrl, 1, 1000);
      }
      
      const serverComments = result.comments || [];
      
      // キャッシュと比較
      const newComments = [];
      const deletedComments = new Set();
      
      // サーバーのコメントをチェック
      for (const comment of serverComments) {
        const cached = this.commentCache.get(comment.id);
        if (!cached) {
          // 新着コメント
          newComments.push(comment);
        } else if (cached.isDeleted !== comment.isDeleted) {
          // 削除状態が変更されたコメント
          newComments.push(comment);
        }
        this.commentCache.set(comment.id, comment);
      }
      
      // キャッシュにあってサーバーにないコメントを削除済みとしてマーク
      for (const [commentId, cachedComment] of this.commentCache.entries()) {
        const exists = serverComments.find(c => c.id === commentId);
        if (!exists) {
          deletedComments.add(commentId);
          this.commentCache.delete(commentId);
        }
      }
      
      // 新着コメントや削除があった場合のみ更新
      if (newComments.length > 0 || deletedComments.size > 0) {
        // キャッシュを更新
        this.cacheTimestamp = Date.now();
        // キャッシュを永続化（変更があった場合のみ）
        this.saveCommentCache();
        
        // 掲示板が表示されている場合は更新
        if (this.isBoardVisible) {
          await this.reloadBoard();
        }
      }
    } catch (error) {
      console.error('[NurikabeGhost] バックグラウンド同期エラー:', error);
    } finally {
      this.isSyncing = false;
    }
  }
  
  /**
   * コメントキャッシュを永続化
   */
  saveCommentCache() {
    const pageUrl = window.location.href;
    const cachedComments = Array.from(this.commentCache.values());
    chrome.storage.local.set({
      [`comment_cache_${pageUrl}`]: cachedComments,
      [`cache_timestamp_${pageUrl}`]: this.cacheTimestamp || Date.now(),
    });
    console.log('[NurikabeGhost] キャッシュを保存:', cachedComments.length, '件');
  }
  
  /**
   * >>Nポップアップを作成
   */
  createResPopup(resNumber, parentElement = null) {
    // レス番からコメントIDを取得
    let targetCommentId = null;
    for (const [commentId, number] of this.commentNumbers.entries()) {
      if (number === resNumber) {
        targetCommentId = commentId;
        break;
      }
    }
    
    if (!targetCommentId) return null;
    
    const comment = this.commentCache.get(targetCommentId);
    if (!comment) return null;
    
    // ハンドルネームとトリップコードを組み合わせ
    let author = comment.displayName || '匿名';
    if (comment.tripCode) {
      author = `${author}#${comment.tripCode}`;
    }
    
    // ポップアップ要素を作成
    const popup = document.createElement('div');
    popup.className = 'res-popup';
    popup.dataset.resNumber = resNumber;
    popup.dataset.parentId = parentElement ? parentElement.dataset.resNumber : '';
    
    // テーマに応じた色を設定
    const isDark = this.theme === 'dark';
    const popupBg = isDark ? '#2d2d2d' : '#ffffff';
    const popupBorder = isDark ? '#555555' : '#0066cc';
    const popupText = isDark ? '#f5f5f5' : '#333333';
    const popupMeta = isDark ? '#cccccc' : '#666666';
    const popupResNumber = isDark ? '#66aaff' : '#0066cc';
    const popupAuthor = isDark ? '#e8e8e8' : '#333333';
    const popupBorderBottom = isDark ? '#444444' : '#e0e0e0';
    
    popup.style.cssText = `
      position: fixed;
      background: ${popupBg} !important;
      border: 2px solid ${popupBorder} !important;
      border-radius: 8px;
      padding: 12px;
      max-width: 400px;
      max-height: 300px;
      overflow-y: auto;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
      font-size: 14px !important;
      color: ${popupText} !important;
      cursor: move;
    `;
    
    // レス番と投稿者情報
    const metaDiv = document.createElement('div');
    metaDiv.style.cssText = `
      display: flex;
      align-items: center;
      margin-bottom: 8px;
      padding-bottom: 8px;
      border-bottom: 1px solid ${popupBorderBottom} !important;
      font-size: 12px !important;
      color: ${popupMeta} !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
    `;
    
    const resNumberSpan = document.createElement('span');
    resNumberSpan.style.cssText = `font-weight: bold !important; color: ${popupResNumber} !important; margin-right: 8px !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;`;
    resNumberSpan.textContent = `${resNumber}:`;
    metaDiv.appendChild(resNumberSpan);
    
    const authorSpan = document.createElement('span');
    authorSpan.style.cssText = `font-weight: bold !important; color: ${popupAuthor} !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;`;
    authorSpan.textContent = this.escapeHtml(author);
    metaDiv.appendChild(authorSpan);
    
    // ホストバッジ
    if (comment.isHost) {
      const hostBadge = document.createElement('span');
      hostBadge.style.cssText = 'background: #ff8800; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 6px; font-weight: bold;';
      hostBadge.textContent = 'ホスト';
      metaDiv.appendChild(hostBadge);
    }
    
    popup.appendChild(metaDiv);
    
    // ポップアップのタイマー管理用
    popup.dataset.closeTimer = null;
    
    // ポップアップにマウスオーバーしたらタイマーをクリア
    popup.addEventListener('mouseenter', () => {
      if (popup.dataset.closeTimer) {
        clearTimeout(popup.dataset.closeTimer);
        popup.dataset.closeTimer = null;
      }
    });
    
    // ポップアップからマウスリーブしたら0.5秒後に閉じる
    popup.addEventListener('mouseleave', (e) => {
      // マウスが子窓（孫窓含む）に移動したかチェック
      const relatedTarget = e.relatedTarget;
      if (relatedTarget) {
        // マウスが子窓に移動した場合は閉じない
        let currentElement = relatedTarget;
        while (currentElement && currentElement !== document.body) {
          if (currentElement.classList && currentElement.classList.contains('res-popup')) {
            // 子窓のいずれかに移動した
            return;
          }
          currentElement = currentElement.parentElement;
        }
      }
      
      // 子窓が存在する場合は閉じない（孫窓も含む）
      if (!this.hasChildPopups(popup)) {
        popup.dataset.closeTimer = setTimeout(() => {
          // 再度チェック（子窓がまだ存在する場合）
          if (!this.hasChildPopups(popup)) {
            this.closeResPopup(popup);
            // 親窓もチェックして閉じる
            this.closeParentPopups(popup);
          }
        }, 500);
      }
    });
    
    // コメント内容
    const content = document.createElement('div');
    const contentColor = isDark ? '#f5f5f5' : '#333333';
    content.style.cssText = `
      color: ${contentColor} !important;
      white-space: pre-wrap;
      word-wrap: break-word;
      line-height: 1.6;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
      font-size: 14px !important;
    `;
    const processedContent = this.processResReferences(comment.content);
    content.innerHTML = processedContent;
    popup.appendChild(content);
    
    // ドラッグ機能
    this.setupPopupDrag(popup);
    
    // >>N参照にマウスオーバーとクリックイベントを追加（孫窓対応）
    content.querySelectorAll('.res-reference').forEach(ref => {
      ref.addEventListener('mouseenter', (e) => {
        this.updateMousePosition(e);
        const targetResNum = parseInt(ref.dataset.resNumber);
        const childPopup = this.popupWindows.get(targetResNum);
        if (childPopup) {
          // 既存のタイマーをクリア
          if (childPopup.dataset.closeTimer) {
            clearTimeout(childPopup.dataset.closeTimer);
            childPopup.dataset.closeTimer = null;
          }
        } else {
          // ポップアップを表示
          const newChildPopup = this.createResPopup(targetResNum, popup);
          if (newChildPopup) {
            newChildPopup.style.left = `${e.clientX + 10}px`;
            newChildPopup.style.top = `${e.clientY + 10}px`;
          }
        }
      });
      ref.addEventListener('mouseleave', (e) => {
        this.updateMousePosition(e);
        const targetResNum = parseInt(ref.dataset.resNumber);
        const childPopup = this.popupWindows.get(targetResNum);
        if (childPopup) {
          // マウスが孫窓に移動したかチェック
          const relatedTarget = e.relatedTarget;
          if (relatedTarget) {
            let currentElement = relatedTarget;
            while (currentElement && currentElement !== document.body) {
              if (currentElement.classList && currentElement.classList.contains('res-popup')) {
                // 孫窓に移動した
                return;
              }
              currentElement = currentElement.parentElement;
            }
          }
          
          // 既存のタイマーをクリア
          if (childPopup.dataset.closeTimer) {
            clearTimeout(childPopup.dataset.closeTimer);
            childPopup.dataset.closeTimer = null;
          }
          // 0.5秒後に閉じるタイマーを設定
          childPopup.dataset.closeTimer = setTimeout(() => {
            // 孫窓が存在する場合は閉じない（再帰的チェック）
            if (!this.hasChildPopups(childPopup)) {
              this.closeResPopup(childPopup);
              // 親窓もチェックして閉じる
              this.closeParentPopups(childPopup);
            }
          }, 500);
        }
      });
      ref.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetResNum = parseInt(ref.dataset.resNumber);
        // クリックで該当レスまでスクロール
        this.scrollToResNumber(targetResNum);
      });
    });
    
    // 親要素があれば、親が消えたときにこのポップアップも消す
    if (parentElement) {
      const observer = new MutationObserver(() => {
        if (!document.contains(parentElement)) {
          this.closeResPopup(popup);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    
    document.body.appendChild(popup);
    this.popupWindows.set(resNumber, popup);
    
    return popup;
  }
  
  /**
   * ポップアップをドラッグ可能にする
   */
  setupPopupDrag(popup) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;
    
    const header = popup.querySelector('div');
    header.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = popup.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      popup.style.left = `${startLeft + deltaX}px`;
      popup.style.top = `${startTop + deltaY}px`;
    });
    
    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }
  
  /**
   * >>Nクリック処理
   */
  handleResClick(resNumber, parentPopup = null) {
    // クリックで該当レスまでスクロール
    this.scrollToResNumber(resNumber);
  }
  
  /**
   * 指定されたレス番までスクロール（ページネーション対応）
   */
  scrollToResNumber(resNumber) {
    // レス番からコメントIDを取得
    let targetCommentId = null;
    for (const [commentId, number] of this.commentNumbers.entries()) {
      if (number === resNumber) {
        targetCommentId = commentId;
        break;
      }
    }
    
    if (!targetCommentId) {
      console.warn('[NurikabeGhost] レス番が見つかりません:', resNumber);
      return;
    }
    
    // コメント要素を検索
    let commentElement = this.boardElement.querySelector(`[data-comment-id="${targetCommentId}"]`);
    
    // 現在のページにない場合は、該当ページを表示
    if (!commentElement) {
      // 全コメントから該当コメントを検索
      const allComments = Array.from(this.commentCache.values())
        .filter(c => !c.isDeleted)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      const targetComment = allComments.find(c => c.id === targetCommentId);
      if (!targetComment) {
        console.warn('[NurikabeGhost] コメントが見つかりません:', targetCommentId);
        return;
      }
      
      // 該当コメントがどのページにあるか計算
      const commentIndex = allComments.findIndex(c => c.id === targetCommentId);
      const targetPage = Math.floor(commentIndex / this.commentsPerPage) + 1;
      
      // 該当ページを表示
      this.currentPage = targetPage;
      this.showAll = false;
      this.displayComments(allComments);
      
      // 再描画後に要素を取得
      commentElement = this.boardElement.querySelector(`[data-comment-id="${targetCommentId}"]`);
    }
    
    if (commentElement) {
      // スクロール
      const commentsList = this.boardElement.querySelector('.nurikabe-board-comments-list');
      if (commentsList) {
        commentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // ハイライト効果
        const originalBg = commentElement.style.background;
        commentElement.style.background = '#fff3cd';
        setTimeout(() => {
          commentElement.style.background = originalBg;
        }, 2000);
      }
    }
  }
  
  /**
   * ポップアップを閉じる
   */
  closeResPopup(popup) {
    const resNumber = popup.dataset.resNumber;
    
    // タイマーをクリア
    if (popup.dataset.closeTimer) {
      clearTimeout(popup.dataset.closeTimer);
      popup.dataset.closeTimer = null;
    }
    
    this.popupWindows.delete(parseInt(resNumber));
    popup.remove();
    
    // 子ポップアップも閉じる
    const childPopups = document.querySelectorAll(`.res-popup[data-parent-id="${resNumber}"]`);
    childPopups.forEach(child => {
      this.closeResPopup(child);
    });
  }
  
  /**
   * 子ポップアップが存在するかチェック（再帰的：孫窓も含む）
   */
  hasChildPopups(popup) {
    const resNumber = popup.dataset.resNumber;
    // 直接の子窓をチェック
    const directChildren = Array.from(this.popupWindows.values()).filter(p => 
      p.dataset.parentId === resNumber
    );
    
    if (directChildren.length > 0) {
      return true;
    }
    
    // 孫窓以下も再帰的にチェック（直接の子窓が存在する場合のみ）
    for (const child of directChildren) {
      if (this.hasChildPopups(child)) {
        return true;
      }
    }
    
    return false;
  }
  
  /**
   * 親ポップアップを閉じる（子窓が存在しない場合のみ）
   */
  closeParentPopups(popup) {
    const parentId = popup.dataset.parentId;
    if (!parentId) return;
    
    // 親ポップアップを取得
    const parentPopup = Array.from(this.popupWindows.values()).find(p => 
      p.dataset.resNumber === parentId
    );
    
    if (parentPopup) {
      // 親窓に他の子窓が存在しない場合のみ閉じる
      if (!this.hasChildPopups(parentPopup)) {
        // タイマーをクリア
        if (parentPopup.dataset.closeTimer) {
          clearTimeout(parentPopup.dataset.closeTimer);
          parentPopup.dataset.closeTimer = null;
        }
        // 親窓を閉じる
        this.closeResPopup(parentPopup);
        // さらに上の親窓もチェック
        this.closeParentPopups(parentPopup);
      }
    }
  }
  
  /**
   * クリーンアップ
   */
  destroy() {
    if (this.wheelListener) {
      const wheelArea = this.ghostElement?.querySelector('.nurikabe-ghost-wheel-area');
      if (wheelArea) {
        wheelArea.removeEventListener('wheel', this.wheelListener);
      }
    }
    
    if (this.ghostElement) {
      this.ghostElement.remove();
    }
    
    if (this.notificationElement) {
      this.notificationElement.remove();
    }
  }
}

// ページ読み込み時にゴーストを初期化
let ghostInstance = null;

// 既に読み込まれている場合の処理
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    ghostInstance = new NurikabeGhost();
  });
} else {
  ghostInstance = new NurikabeGhost();
}

// ページ遷移時のクリーンアップ
window.addEventListener('beforeunload', () => {
  if (ghostInstance) {
    ghostInstance.destroy();
  }
});

