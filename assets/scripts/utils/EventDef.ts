/**
 * 全局事件定义
 * 使用字符串常量集中管理事件名，避免拼写错误
 */

export const GameEvent = {
    // ============ 游戏流程事件 ============
    /** 游戏开始 */
    GAME_START: 'game-start',
    /** 游戏暂停 */
    GAME_PAUSE: 'game-pause',
    /** 游戏恢复 */
    GAME_RESUME: 'game-resume',
    /** 游戏结束 */
    GAME_OVER: 'game-over',
    /** 游戏重新开始 */
    GAME_RESTART: 'game-restart',
    /** 返回主菜单 */
    BACK_TO_MENU: 'back-to-menu',

    // ============ 角色事件 ============
    /** 角色跳跃 */
    PLAYER_JUMP: 'player-jump',
    /** 角色滑行 */
    PLAYER_SLIDE: 'player-slide',
    /** 角色换道 */
    PLAYER_CHANGE_LANE: 'player-change-lane',
    /** 角色碰撞障碍物 */
    PLAYER_HIT: 'player-hit',
    /** 角色死亡 */
    PLAYER_DEAD: 'player-dead',

    // ============ 收集事件 ============
    /** 收集金币 */
    COIN_COLLECTED: 'coin-collected',
    /** 收集道具 */
    ITEM_COLLECTED: 'item-collected',

    // ============ 分数事件 ============
    /** 分数更新 */
    SCORE_UPDATE: 'score-update',
    /** 金币数更新 */
    COIN_UPDATE: 'coin-update',
    /** 距离更新 */
    DISTANCE_UPDATE: 'distance-update',
    /** 新最高分 */
    NEW_HIGH_SCORE: 'new-high-score',

    // ============ UI 事件 ============
    /** 显示 UI 面板 */
    SHOW_UI: 'show-ui',
    /** 隐藏 UI 面板 */
    HIDE_UI: 'hide-ui',

    // ============ 难度事件 ============
    /** 难度提升 */
    DIFFICULTY_UP: 'difficulty-up',
    /** 速度变化 */
    SPEED_CHANGE: 'speed-change',
} as const;
