/**
 * バックグラウンドスクリプト
 * 拡張機能の状態管理と通知管理を行う
 */

// APIベースURL（環境に応じて自動切り替え）
function getApiBaseUrl() {
  // 開発環境のチェック（localhostで動作している場合）
  if (chrome.runtime.id === 'development' || chrome.runtime.id === '') {
    return 'https://ogiharadevelopment.net/api';
  }
  // 本番環境
  return 'https://ogiharadevelopment.net/api';
}

const API_BASE_URL = getApiBaseUrl();
console.log('[Background] API_BASE_URL:', API_BASE_URL);

/**
 * 拡張機能情報を取得
 * 本番環境では実際の拡張機能IDとバージョンを取得
 * 取得できない場合は一時的に仮のIDを使用
 */
function getExtensionInfo() {
  try {
    // 実際の拡張機能IDを取得
    let extensionId = chrome.runtime.id;
    const manifest = chrome.runtime.getManifest();
    let extensionVersion = manifest.version || '1.0.0';
    
    // 拡張機能IDが取得できない、または空の場合はdevelopment IDを使用
    if (!extensionId || extensionId === '') {
      extensionId = 'development';
      console.log('[Background] 拡張機能IDが取得できないため、development IDを使用:', extensionId);
    }
    
    console.log('[Background] 拡張機能情報:', { extensionId, extensionVersion, apiUrl: API_BASE_URL });
    
    return {
      extensionId,
      extensionVersion,
    };
  } catch (error) {
    console.error('[Background] 拡張機能情報取得エラー:', error);
    return {
      extensionId: 'development',
      extensionVersion: '1.0.0',
    };
  }
}

/**
 * APIリクエストを実行
 */
async function makeApiRequest(url, options = {}) {
  try {
    console.log('[Background] APIリクエスト開始:', { url, method: options.method || 'GET' });
    
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    console.log('[Background] APIリクエスト成功');
    return { success: true, data };
  } catch (error) {
    console.error('[Background] APIリクエストエラー:', error);
    return { success: false, error: error.message };
  }
}

// ユーザーIDを取得または生成（初回起動時または未設定の場合）
async function getOrInitializeUserId() {
  try {
    // chrome.storage.localから既存のユーザーIDを取得
    const stored = await chrome.storage.local.get(['userId']);
    if (stored.userId) {
      console.log('[Background] 既存のユーザーIDを取得:', stored.userId);
      return stored.userId;
    }
    
    // ユーザーIDが未設定の場合、サーバーから取得
    console.log('[Background] ユーザーIDが未設定、サーバーから取得を試みます');
    const extensionInfo = getExtensionInfo();
    const baseUrl = API_BASE_URL.replace('/api', '');
    
    // ユーザーID取得APIを呼び出し（extensionIdを含める）
    const url = new URL(`${baseUrl}/api/users/me`);
    url.searchParams.set('extensionId', extensionInfo.extensionId);
    url.searchParams.set('extensionVersion', extensionInfo.extensionVersion);
    
    const response = await fetch(url.toString());
    if (response.ok) {
      const data = await response.json();
      const userId = data.userId;
      if (userId) {
        // chrome.storage.localに保存
        await chrome.storage.local.set({ userId: userId });
        console.log('[Background] サーバーから取得したユーザーIDを保存:', userId);
        return userId;
      }
    }
    
    console.warn('[Background] サーバーからユーザーIDを取得できませんでした');
    return null;
  } catch (error) {
    console.error('[Background] ユーザーID取得エラー:', error);
    return null;
  }
}

// 拡張機能のインストール時
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Ghost Online Bulletin Boardがインストールされました');
  // 初回起動時にユーザーIDを取得
  await getOrInitializeUserId();
});

// 拡張機能アイコンをクリックした時
chrome.action.onClicked.addListener(async (tab) => {
  // 本番環境のURL
  const baseUrl = 'https://ogiharadevelopment.net';
  // 拡張機能情報を自動取得（本番環境でも実際のIDとバージョンを取得）
  const extensionInfo = getExtensionInfo();
  
  // ChromeのUI言語を取得
  const uiLanguage = chrome.i18n.getUILanguage();
  const langCode = uiLanguage.split('-')[0].toLowerCase();
  
  // 設定ページのURL（拡張機能ID、言語情報をクエリパラメータに含める）
  // 新着コメントタブがデフォルトで表示されるようにする
  const settingsUrl = `${baseUrl}/?extensionId=${extensionInfo.extensionId}&extensionVersion=${extensionInfo.extensionVersion}&tab=new-comments&lang=${langCode}`;
  
  console.log('[Background] 設定画面を開く:', { settingsUrl, extensionInfo });
  
  // 即座に設定ページを新しいタブで開く（確認ダイアログなし）
  chrome.tabs.create({
    url: settingsUrl
  });
});

// 外部からのメッセージを受信（設定画面などから）
if (chrome.runtime.onMessageExternal) {
  chrome.runtime.onMessageExternal.addListener((request, sender, sendResponse) => {
    console.log('[Background] 外部メッセージ受信:', request, 'sender:', sender);
    
    if (request.type === 'getExtensionId') {
      // 拡張機能IDを返す
      const extensionInfo = getExtensionInfo();
      sendResponse({ extensionId: extensionInfo.extensionId, extensionVersion: extensionInfo.extensionVersion });
      return true;
    }
    
    if (request.type === 'saveSettings') {
      console.log('[Background] 外部からの設定保存リクエスト受信:', request);
      const { settings } = request;
      
      // chrome.storage.localに保存
      chrome.storage.local.set({ 
        theme: settings.theme || 'light',
        handleName: settings.handleName || '',
        isAnonymous: settings.isAnonymous || false,
        tripPassword: settings.tripPassword || ''
      }, () => {
        console.log('[Background] 外部からの設定保存完了, theme:', settings.theme);
        sendResponse({ success: true });
      });
      
      return true; // 非同期レスポンスを許可
    }
    
    return false;
  });
}

// タブの更新を監視（ページ遷移の検出）
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // ページ読み込み完了時に未読コメントをチェック
    // TODO: 実際の未読チェック処理を実装
  }
});

// Content Scriptからのメッセージを受信（統合リスナー）
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Background] メッセージ受信:', request.type || request.action, request);
  
  // 設定保存リクエスト（内部・外部共通）
  if (request.type === 'saveSettings') {
    console.log('[Background] 設定保存リクエスト受信:', request);
    const { settings } = request;
    
    // chrome.storage.localに保存
    chrome.storage.local.set({ 
      theme: settings.theme || 'light',
      handleName: settings.handleName || '',
      isAnonymous: settings.isAnonymous || false,
      tripPassword: settings.tripPassword || ''
    }, () => {
      console.log('[Background] 設定保存完了, theme:', settings.theme);
      sendResponse({ success: true });
    });
    
    return true; // 非同期レスポンスを許可
  }
  
  // APIアクションリクエスト（Content Scriptから）
  if (request.action) {
    // 非同期処理のため、trueを返してsendResponseを後で呼び出す
    (async () => {
      try {
      if (request.action === 'postComment') {
        const { pageUrl, content, displayName, isAnonymous, tripPassword, parentCommentId } = request;
        const extensionInfo = getExtensionInfo();
        
        // トリップパスワードを取得（ストレージから）
        let tripPwd = tripPassword;
        if (!tripPwd) {
          const stored = await chrome.storage.local.get(['tripPassword']);
          tripPwd = stored.tripPassword || null;
        }
        
        console.log('[Background] コメント投稿リクエスト:', { pageUrl, contentLength: content?.length, extensionInfo, parentCommentId });
        console.log('[Background] 送信する拡張機能ID:', extensionInfo.extensionId);
        console.log('[Background] 送信する拡張機能バージョン:', extensionInfo.extensionVersion);
        
        // ユーザーIDを取得
        const userId = await getOrInitializeUserId();
        
        const requestBody = {
          pageUrl,
          content,
          displayName,
          isAnonymous,
          tripPassword: tripPwd,
          parentCommentId: parentCommentId || null,
          extensionInfo: {
            extensionId: extensionInfo.extensionId,
            extensionVersion: extensionInfo.extensionVersion,
          },
          userId: userId, // ユーザーIDを含める
        };
        
        console.log('[Background] リクエストボディ:', JSON.stringify(requestBody, null, 2));
        
        const result = await makeApiRequest(`${API_BASE_URL}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });
        
        console.log('[Background] コメント投稿結果:', result);
        sendResponse(result);
        } else if (request.action === 'getComments') {
          const { pageUrl, page = 1, limit = 50 } = request;
          const extensionInfo = getExtensionInfo();
          
          // ユーザーIDを取得
          const userId = await getOrInitializeUserId();
          
          const url = new URL(`${API_BASE_URL}/comments`);
          url.searchParams.set('pageUrl', pageUrl);
          url.searchParams.set('page', page.toString());
          url.searchParams.set('limit', limit.toString());
          url.searchParams.set('extensionId', extensionInfo.extensionId);
          url.searchParams.set('extensionVersion', extensionInfo.extensionVersion);
          if (userId) {
            url.searchParams.set('userId', userId);
          }
          
          console.log('[Background] コメント取得リクエスト:', url.toString());
          
          const result = await makeApiRequest(url.toString(), {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          console.log('[Background] コメント取得結果:', { success: result.success, count: result.data?.comments?.length || 0 });
          
          sendResponse(result);
        } else if (request.action === 'getCommentsSince') {
          const { pageUrl, sinceCommentId, limit = 1000 } = request;
          const extensionInfo = getExtensionInfo();
          
          // ユーザーIDを取得
          const userId = await getOrInitializeUserId();
          
          const url = new URL(`${API_BASE_URL}/comments/since`);
          url.searchParams.set('pageUrl', pageUrl);
          if (sinceCommentId) {
            url.searchParams.set('sinceCommentId', sinceCommentId);
          }
          url.searchParams.set('limit', limit.toString());
          url.searchParams.set('extensionId', extensionInfo.extensionId);
          url.searchParams.set('extensionVersion', extensionInfo.extensionVersion);
          if (userId) {
            url.searchParams.set('userId', userId);
          }
          
          console.log('[Background] 差分取得リクエスト:', url.toString());
          
          const result = await makeApiRequest(url.toString(), {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          console.log('[Background] 差分取得結果:', { success: result.success, count: result.data?.comments?.length || 0 });
          
          sendResponse(result);
          sendResponse(result);
        } else if (request.action === 'checkBoardFollow') {
          const { pageUrl } = request;
          const extensionInfo = getExtensionInfo();
          
          const url = new URL(`${API_BASE_URL}/board-follows/check`);
          url.searchParams.set('pageUrl', pageUrl);
          url.searchParams.set('extensionId', extensionInfo.extensionId);
          url.searchParams.set('extensionVersion', extensionInfo.extensionVersion);
          
          console.log('[Background] フォロー状態確認リクエスト:', url.toString());
          
          const result = await makeApiRequest(url.toString(), {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          console.log('[Background] フォロー状態確認結果:', result);
          sendResponse(result);
        } else if (request.action === 'followBoard') {
          const { pageUrl, pageTitle, faviconUrl } = request;
          const extensionInfo = getExtensionInfo();
          
          // ユーザーIDを取得
          const userId = await getOrInitializeUserId();
          
          console.log('[Background] フォローリクエスト:', { pageUrl, pageTitle, extensionInfo });
          console.log('[Background] 送信する拡張機能ID:', extensionInfo.extensionId);
          console.log('[Background] 送信する拡張機能バージョン:', extensionInfo.extensionVersion);
          
          const requestBody = {
            pageUrl,
            pageTitle,
            faviconUrl,
            extensionInfo: {
              extensionId: extensionInfo.extensionId,
              extensionVersion: extensionInfo.extensionVersion,
            },
            userId: userId, // ユーザーIDを含める
          };
          
          console.log('[Background] リクエストボディ:', JSON.stringify(requestBody, null, 2));
          
          const result = await makeApiRequest(`${API_BASE_URL}/board-follows`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
          });
          
          console.log('[Background] フォロー結果:', result);
          sendResponse(result);
        } else if (request.action === 'unfollowBoard') {
          const { pageUrl } = request;
          const extensionInfo = getExtensionInfo();
          
          // ユーザーIDを取得
          const userId = await getOrInitializeUserId();
          
          console.log('[Background] アンフォローリクエスト:', { pageUrl });
          
          const result = await makeApiRequest(`${API_BASE_URL}/board-follows`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              pageUrl,
              extensionInfo: {
                extensionId: extensionInfo.extensionId,
                extensionVersion: extensionInfo.extensionVersion,
              },
              userId: userId, // ユーザーIDを含める
            }),
          });
          
          console.log('[Background] アンフォロー結果:', result);
          sendResponse(result);
        } else if (request.action === 'getFollowedBoards') {
          const extensionInfo = getExtensionInfo();
          
          // ユーザーIDを取得
          const userId = await getOrInitializeUserId();
          
          const url = new URL(`${API_BASE_URL}/board-follows`);
          url.searchParams.set('extensionId', extensionInfo.extensionId);
          url.searchParams.set('extensionVersion', extensionInfo.extensionVersion);
          if (userId) {
            url.searchParams.set('userId', userId);
          }
          
          console.log('[Background] フォロー一覧取得リクエスト:', url.toString());
          
          const result = await makeApiRequest(url.toString(), {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          console.log('[Background] フォロー一覧取得結果:', result);
          sendResponse(result);
        } else {
          console.warn('[Background] 未知のアクション:', request.action);
          sendResponse({ success: false, error: 'Unknown action: ' + request.action });
        }
      } catch (error) {
        console.error('[Background] メッセージ処理エラー:', error);
        sendResponse({ success: false, error: error.message || 'Internal error' });
      }
    })();
    
    // 非同期処理のためtrueを返す
    return true;
  }
  
  // 未知のメッセージタイプ
  console.warn('[Background] 未知のメッセージタイプ:', request);
  return false;
});

