/**
 * 游戏常量定义
 *
 * 坐标系约定（Cocos Creator 3D 默认）：
 * - 角色沿 **-Z 方向** 前进（摄像机默认朝 -Z 看）
 * - X 轴：左（-X）右（+X）
 * - Y 轴：上下
 */

/** 游戏状态枚举 */
export enum GameState {
    INIT = 0,
    MENU,
    PLAYING,
    PAUSED,
    GAME_OVER,
}

/** 角色状态枚举 */
export enum PlayerState {
    IDLE = 0,
    RUNNING,
    JUMPING,
    SLIDING,
    CHANGING_LANE,
    DEAD,
}

/** 车道索引 */
export enum LaneIndex {
    LEFT = -1,
    CENTER = 0,
    RIGHT = 1,
}

/** 障碍物类型 */
export enum ObstacleType {
    /** 低障碍 - 需要跳跃躲避 */
    LOW = 0,
    /** 高障碍 - 需要滑行躲避 */
    HIGH,
    /** 全宽障碍 - 需要切换车道 */
    FULL_WIDTH,
}

/** 游戏配置常量 */
export const GameConfig = {
    // ============ 车道配置 ============
    /** 车道宽度（相邻车道中心间距） */
    LANE_WIDTH: 3.0,
    /** 车道切换时间（秒） */
    LANE_SWITCH_DURATION: 0.2,

    // ============ 角色配置 ============
    /** 角色初始前进速度 */
    PLAYER_INIT_SPEED: 10,
    /** 角色最大前进速度 */
    PLAYER_MAX_SPEED: 30,
    /** 速度递增率（每秒增加） */
    SPEED_INCREMENT: 0.05,
    /** 跳跃高度 */
    JUMP_HEIGHT: 2.5,
    /** 跳跃持续时间（秒） */
    JUMP_DURATION: 0.6,
    /** 滑行持续时间（秒） */
    SLIDE_DURATION: 0.8,
    /** 角色正常碰撞体高度 */
    PLAYER_NORMAL_HEIGHT: 2.0,
    /** 角色滑行碰撞体高度 */
    PLAYER_SLIDE_HEIGHT: 0.6,

    // ============ 道路配置 ============
    /** 单段道路长度 */
    ROAD_LENGTH: 20,
    /** 同时存在的道路段数量 */
    ROAD_POOL_SIZE: 6,
    /** 道路回收距离（角色后方多远回收） */
    ROAD_RECYCLE_DISTANCE: 30,
    /** 道路预生成距离（角色前方多远生成） */
    ROAD_SPAWN_DISTANCE: 80,

    // ============ 障碍物配置 ============
    /** 障碍物最小间距 */
    OBSTACLE_MIN_GAP: 8,
    /** 障碍物最大间距 */
    OBSTACLE_MAX_GAP: 20,
    /** 初始难度（0-1） */
    INITIAL_DIFFICULTY: 0.2,
    /** 最大难度（0-1） */
    MAX_DIFFICULTY: 0.9,
    /** 达到最大难度的距离 */
    MAX_DIFFICULTY_DISTANCE: 2000,

    // ============ 金币配置 ============
    /** 金币行的长度（金币数量） */
    COIN_ROW_LENGTH: 5,
    /** 金币间距 */
    COIN_SPACING: 2.0,
    /** 金币旋转速度（度/秒） */
    COIN_ROTATION_SPEED: 180,
    /** 金币悬浮高度 */
    COIN_HEIGHT: 1.0,
    /** 单个金币分值 */
    COIN_VALUE: 10,

    // ============ 摄像机配置 ============
    /** 摄像机跟随偏移（相对于角色） */
    CAMERA_OFFSET_X: 0,
    CAMERA_OFFSET_Y: 8,
    CAMERA_OFFSET_Z: 12,
    /** 摄像机跟随平滑度（越大越快，建议 0.3~0.8） */
    CAMERA_SMOOTH: 0.5,
    /** 摄像机看向角色的偏移 */
    CAMERA_LOOK_OFFSET_Y: 1.0,

    // ============ 触摸输入配置 ============
    /** 滑动最小距离判定（像素） */
    SWIPE_MIN_DISTANCE: 50,
    /** 滑动最大时间（毫秒） */
    SWIPE_MAX_TIME: 300,

    // ============ 对象池配置 ============
    POOL_INIT_SIZE_ROAD: 6,
    POOL_INIT_SIZE_OBSTACLE: 10,
    POOL_INIT_SIZE_COIN: 30,
    POOL_INIT_SIZE_EFFECT: 5,
} as const;
