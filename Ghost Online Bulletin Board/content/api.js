/**
 * API接続ユーティリティ
 * Background Script経由でサーバーAPIへの接続を管理
 * （許可不要、CSPの影響を受けない）
 */

/**
 * Background Scriptにメッセージを送信
 */
function sendMessageToBackground(message) {
  return new Promise((resolve, reject) => {
    // 拡張機能のコンテキストがない場合はエラーを返す（設定ページなど）
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) {
      const error = new Error('Extension context invalidated');
      console.warn('[API] 拡張機能コンテキストが利用できません（設定ページなど）');
      reject(error);
      return;
    }
    
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        const errorMessage = chrome.runtime.lastError.message;
        // Extension context invalidated エラーの場合は無視
        if (errorMessage && errorMessage.includes('Extension context invalidated')) {
          console.warn('[API] 拡張機能コンテキストが無効です（設定ページなど）');
          reject(new Error('Extension context invalidated'));
          return;
        }
        console.error('[API] メッセージ送信エラー:', chrome.runtime.lastError);
        reject(new Error(errorMessage));
        return;
      }
      
      // レスポンスが存在しない場合
      if (!response) {
        console.error('[API] レスポンスが存在しません');
        reject(new Error('No response from background script'));
        return;
      }
      
      // 成功の場合
      if (response.success) {
        // dataプロパティが存在する場合はそれを返す、存在しない場合はレスポンス全体を返す
        resolve(response.data !== undefined ? response.data : response);
      } else {
        // エラーの場合
        const errorMessage = response.error || 'Unknown error';
        console.error('[API] エラーレスポンス:', errorMessage);
        reject(new Error(errorMessage));
      }
    });
  });
}

/**
 * コメントを投稿
 * @param {string} pageUrl - ページURL
 * @param {string} content - コメント内容
 * @param {string|null} displayName - 表示名（nullの場合は匿名）
 * @param {boolean} isAnonymous - 匿名表示かどうか
 * @param {string|null} tripPassword - トリップパスワード
 * @param {string|null} parentCommentId - 親コメントID（返信の場合）
 * @returns {Promise<Object>} 投稿結果
 */
async function postComment(pageUrl, content, displayName = null, isAnonymous = false, tripPassword = null, parentCommentId = null) {
  try {
    console.log('[API] コメント投稿開始:', { pageUrl, contentLength: content.length, displayName, isAnonymous, hasTripPassword: !!tripPassword, parentCommentId });
    
    const result = await sendMessageToBackground({
      action: 'postComment',
      pageUrl,
      content,
      displayName,
      isAnonymous,
      tripPassword,
      parentCommentId,
    });
    
    console.log('[API] コメント投稿成功:', result);
    return result;
  } catch (error) {
    console.error('[API] コメント投稿エラー:', error);
    throw error;
  }
}

/**
 * コメントを取得
 * @param {string} pageUrl - ページURL
 * @param {number} page - ページ番号（デフォルト: 1）
 * @param {number} limit - 取得件数（デフォルト: 50）
 * @returns {Promise<Object>} コメント一覧
 */
async function getComments(pageUrl, page = 1, limit = 50) {
  try {
    console.log('[API] コメント取得開始:', { pageUrl, page, limit });
    
    const result = await sendMessageToBackground({
      action: 'getComments',
      pageUrl,
      page,
      limit,
    });
    
    console.log('[API] コメント取得成功:', { count: result.comments?.length || 0 });
    return result;
  } catch (error) {
    console.error('[API] コメント取得エラー:', error);
    throw error;
  }
}

/**
 * 掲示板のフォロー状態を確認
 * @param {string} pageUrl - ページURL
 * @returns {Promise<Object>} フォロー状態
 */
async function checkBoardFollow(pageUrl) {
  try {
    console.log('[API] フォロー状態確認開始:', { pageUrl });
    
    const result = await sendMessageToBackground({
      action: 'checkBoardFollow',
      pageUrl,
    });
    
    console.log('[API] フォロー状態確認成功:', result);
    return result;
  } catch (error) {
    console.error('[API] フォロー状態確認エラー:', error);
    throw error;
  }
}

/**
 * 掲示板をフォロー
 * @param {string} pageUrl - ページURL
 * @param {string} pageTitle - ページタイトル
 * @param {string|null} faviconUrl - ファビコンURL
 * @returns {Promise<Object>} フォロー結果
 */
async function followBoard(pageUrl, pageTitle, faviconUrl) {
  try {
    console.log('[API] フォロー開始:', { pageUrl, pageTitle, faviconUrl });
    
    const result = await sendMessageToBackground({
      action: 'followBoard',
      pageUrl,
      pageTitle,
      faviconUrl,
    });
    
    console.log('[API] フォロー成功:', result);
    return result;
  } catch (error) {
    console.error('[API] フォローエラー:', error);
    throw error;
  }
}

/**
 * 掲示板のフォローを解除
 * @param {string} pageUrl - ページURL
 * @returns {Promise<Object>} アンフォロー結果
 */
async function unfollowBoard(pageUrl) {
  try {
    console.log('[API] アンフォロー開始:', { pageUrl });
    
    const result = await sendMessageToBackground({
      action: 'unfollowBoard',
      pageUrl,
    });
    
    console.log('[API] アンフォロー成功:', result);
    return result;
  } catch (error) {
    console.error('[API] アンフォローエラー:', error);
    throw error;
  }
}

/**
 * 差分取得（指定したコメントID以降の新着コメントを取得）
 * @param {string} pageUrl - ページURL
 * @param {string} sinceCommentId - このコメントID以降を取得
 * @param {number} limit - 取得件数（デフォルト: 1000）
 * @returns {Promise<Object>} コメント一覧
 */
async function getCommentsSince(pageUrl, sinceCommentId, limit = 1000) {
  try {
    console.log('[API] 差分取得開始:', { pageUrl, sinceCommentId, limit });
    
    const result = await sendMessageToBackground({
      action: 'getCommentsSince',
      pageUrl,
      sinceCommentId,
      limit,
    });
    
    console.log('[API] 差分取得成功:', { count: result.comments?.length || 0 });
    return result;
  } catch (error) {
    console.error('[API] 差分取得エラー:', error);
    throw error;
  }
}

/**
 * クライアント側ストレージ管理: フォロー情報
 */

/**
 * フォロー中の掲示板一覧を取得（クライアント側ストレージから）
 * @returns {Promise<Array>} フォロー中の掲示板一覧
 */
async function getFollowedBoardsLocal() {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      resolve([]);
      return;
    }
    
    chrome.storage.local.get(['followed_boards'], (result) => {
      const follows = result.followed_boards || [];
      console.log('[API] ローカルストレージからフォロー一覧を取得:', follows.length, '件');
      resolve(follows);
    });
  });
}

/**
 * 掲示板をフォロー（クライアント側ストレージに保存）
 * @param {string} pageUrl - ページURL
 * @param {string} pageTitle - ページタイトル
 * @param {string|null} faviconUrl - ファビコンURL
 * @returns {Promise<Object>} フォロー結果
 */
async function followBoardLocal(pageUrl, pageTitle, faviconUrl) {
  return new Promise((resolve, reject) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      reject(new Error('chrome.storage.local is not available'));
      return;
    }
    
    chrome.storage.local.get(['followed_boards'], (result) => {
      const follows = result.followed_boards || [];
      
      // 既にフォロー中の場合は更新、なければ追加
      const existingIndex = follows.findIndex(f => f.pageUrl === pageUrl);
      const followItem = {
        pageUrl,
        pageTitle: pageTitle || document.title || 'タイトル不明',
        faviconUrl: faviconUrl || null,
        createdAt: existingIndex >= 0 ? follows[existingIndex].createdAt : new Date().toISOString(),
        lastCheckedAt: null,
        lastCommentId: null,
      };
      
      if (existingIndex >= 0) {
        follows[existingIndex] = followItem;
      } else {
        follows.push(followItem);
      }
      
      chrome.storage.local.set({ followed_boards: follows }, () => {
        console.log('[API] ローカルストレージにフォロー情報を保存:', followItem);
        resolve({ success: true, follow: followItem });
      });
    });
  });
}

/**
 * 掲示板のフォローを解除（クライアント側ストレージから削除）
 * @param {string} pageUrl - ページURL
 * @returns {Promise<Object>} アンフォロー結果
 */
async function unfollowBoardLocal(pageUrl) {
  return new Promise((resolve, reject) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      reject(new Error('chrome.storage.local is not available'));
      return;
    }
    
    chrome.storage.local.get(['followed_boards'], (result) => {
      const follows = result.followed_boards || [];
      const filtered = follows.filter(f => f.pageUrl !== pageUrl);
      
      chrome.storage.local.set({ followed_boards: filtered }, () => {
        console.log('[API] ローカルストレージからフォロー情報を削除:', pageUrl);
        resolve({ success: true });
      });
    });
  });
}

/**
 * フォロー状態を確認（クライアント側ストレージから）
 * @param {string} pageUrl - ページURL
 * @returns {Promise<boolean>} フォロー中かどうか
 */
async function checkBoardFollowLocal(pageUrl) {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      resolve(false);
      return;
    }
    
    chrome.storage.local.get(['followed_boards'], (result) => {
      const follows = result.followed_boards || [];
      const isFollowing = follows.some(f => f.pageUrl === pageUrl);
      console.log('[API] ローカルストレージからフォロー状態を確認:', pageUrl, isFollowing);
      resolve(isFollowing);
    });
  });
}

/**
 * クライアント側ストレージ管理: 履歴（レスしたサイト）
 */

/**
 * レスしたサイト一覧を取得（クライアント側ストレージから）
 * @returns {Promise<Array>} レスしたサイト一覧
 */
async function getCommentedPagesLocal() {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      resolve([]);
      return;
    }
    
    chrome.storage.local.get(['commented_pages'], (result) => {
      const pages = result.commented_pages || [];
      console.log('[API] ローカルストレージから履歴一覧を取得:', pages.length, '件');
      resolve(pages);
    });
  });
}

/**
 * レスしたサイトを履歴に追加（クライアント側ストレージに保存）
 * @param {string} pageUrl - ページURL
 * @param {string} pageTitle - ページタイトル
 * @returns {Promise<Object>} 保存結果
 */
async function addCommentedPageLocal(pageUrl, pageTitle) {
  return new Promise((resolve, reject) => {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      reject(new Error('chrome.storage.local is not available'));
      return;
    }
    
    chrome.storage.local.get(['commented_pages'], (result) => {
      const pages = result.commented_pages || [];
      
      // 既に存在する場合は更新、なければ追加（最新の日時で更新）
      const existingIndex = pages.findIndex(p => p.pageUrl === pageUrl);
      const pageItem = {
        pageUrl,
        pageTitle: pageTitle || document.title || 'タイトル不明',
        lastCommentedAt: new Date().toISOString(),
        firstCommentedAt: existingIndex >= 0 ? pages[existingIndex].firstCommentedAt : new Date().toISOString(),
      };
      
      if (existingIndex >= 0) {
        pages[existingIndex] = pageItem;
        // 最新の日時でソート（最新が先頭）
        pages.sort((a, b) => new Date(b.lastCommentedAt) - new Date(a.lastCommentedAt));
      } else {
        pages.unshift(pageItem); // 先頭に追加（最新が先頭）
      }
      
      // 最大件数を制限（最新500件）
      const maxPages = 500;
      if (pages.length > maxPages) {
        pages.splice(maxPages);
      }
      
      chrome.storage.local.set({ commented_pages: pages }, () => {
        console.log('[API] ローカルストレージに履歴を保存:', pageItem);
        resolve({ success: true, page: pageItem });
      });
    });
  });
}

// グローバルオブジェクトとして公開（Chrome拡張機能用）
window.NurikabeAPI = {
  postComment,
  getComments,
  getCommentsSince,
  checkBoardFollow,
  followBoard,
  unfollowBoard,
  // クライアント側ストレージ管理（新規追加）
  getFollowedBoardsLocal,
  followBoardLocal,
  unfollowBoardLocal,
  checkBoardFollowLocal,
  getCommentedPagesLocal,
  addCommentedPageLocal,
};

