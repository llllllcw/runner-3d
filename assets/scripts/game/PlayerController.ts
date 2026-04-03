import { _decorator, Component, Vec3, input, Input, EventKeyboard, KeyCode, EventTouch } from 'cc';
import { GameConfig, LaneIndex, PlayerState } from '../utils/Constants';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/** 滑动方向 */
enum SwipeDir { NONE, LEFT, RIGHT, UP, DOWN }

/**
 * PlayerController - 角色控制器
 * 
 * 所有移动逻辑统一在 update 中用变量驱动，不使用 tween，
 * 避免 tween 和 setPosition 互相覆盖的问题。
 */
@ccclass('PlayerController')
export class PlayerController extends Component {

    // ============ 角色状态 ============
    private _playerState: PlayerState = PlayerState.IDLE;
    private _currentLane: LaneIndex = LaneIndex.CENTER;
    private _isGrounded: boolean = true;

    // ============ 车道切换 ============
    /** 当前 X 位置 */
    private _currentX: number = 0;
    /** 目标 X 位置（车道切换时的目标） */
    private _targetX: number = 0;

    // ============ 跳跃 ============
    /** 当前 Y 位置 */
    private _currentY: number = 0;
    /** 跳跃速度（Y 方向） */
    private _jumpVelocity: number = 0;
    /** 重力加速度 */
    private _gravity: number = 0;

    // ============ 滑行 ============
    private _slideTimer: number = 0;

    // ============ 触摸输入 ============
    private _touchStartPos: Vec3 = new Vec3();
    private _touchStartTime: number = 0;

    // ============ Getters ============
    public get playerState(): PlayerState { return this._playerState; }
    public get currentLane(): LaneIndex { return this._currentLane; }

    // ============ 生命周期 ============

    onLoad() {
        this._registerInput();
        this._registerEvents();
    }

    onDestroy() {
        this._unregisterInput();
        this._unregisterEvents();
    }

    update(dt: number) {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;
        if (this._playerState === PlayerState.DEAD) return;

        const speed = GameManager.instance.currentSpeed;

        // ---- Z 轴：自动前进（-Z 方向） ----
        const pos = this.node.position;
        const newZ = pos.z - speed * dt;

        // ---- X 轴：车道切换平滑过渡 ----
        const laneSpeed = GameConfig.LANE_WIDTH / GameConfig.LANE_SWITCH_DURATION;
        if (Math.abs(this._currentX - this._targetX) > 0.01) {
            const dir = this._targetX > this._currentX ? 1 : -1;
            this._currentX += dir * laneSpeed * dt;
            // 防止越过目标
            if ((dir > 0 && this._currentX >= this._targetX) ||
                (dir < 0 && this._currentX <= this._targetX)) {
                this._currentX = this._targetX;
                if (this._playerState === PlayerState.CHANGING_LANE) {
                    this._playerState = PlayerState.RUNNING;
                }
            }
        }

        // ---- Y 轴：跳跃物理 ----
        if (!this._isGrounded) {
            this._jumpVelocity -= this._gravity * dt;
            this._currentY += this._jumpVelocity * dt;

            if (this._currentY <= 0) {
                this._currentY = 0;
                this._isGrounded = true;
                this._jumpVelocity = 0;
                if (this._playerState === PlayerState.JUMPING) {
                    this._playerState = PlayerState.RUNNING;
                }
            }
        }

        // ---- 滑行计时 ----
        if (this._playerState === PlayerState.SLIDING) {
            this._slideTimer -= dt;
            if (this._slideTimer <= 0) {
                this._playerState = PlayerState.RUNNING;
                this.node.setScale(1, 1, 1);
            }
        }

        // ---- 统一设置位置 ----
        this.node.setPosition(this._currentX, this._currentY, newZ);

        // 更新距离
        GameManager.instance.updateDistance(dt);
    }

    // ============ 公共方法 ============

    public reset(): void {
        this._playerState = PlayerState.IDLE;
        this._currentLane = LaneIndex.CENTER;
        this._isGrounded = true;
        this._currentX = 0;
        this._targetX = 0;
        this._currentY = 0;
        this._jumpVelocity = 0;
        this._slideTimer = 0;
        this.node.setPosition(0, 0, 0);
        this.node.setScale(1, 1, 1);
    }

    public startRunning(): void {
        this._playerState = PlayerState.RUNNING;
    }

    public die(): void {
        this._playerState = PlayerState.DEAD;
        eventBus.emit(GameEvent.PLAYER_DEAD);
    }

    // ============ 车道切换 ============

    private _changeLane(direction: number): void {
        if (this._playerState === PlayerState.DEAD) return;

        const newLane = this._currentLane + direction;
        if (newLane < LaneIndex.LEFT || newLane > LaneIndex.RIGHT) return;

        this._currentLane = newLane as LaneIndex;
        this._targetX = this._currentLane * GameConfig.LANE_WIDTH;

        if (this._playerState !== PlayerState.JUMPING && this._playerState !== PlayerState.SLIDING) {
            this._playerState = PlayerState.CHANGING_LANE;
        }

        eventBus.emit(GameEvent.PLAYER_CHANGE_LANE, this._currentLane);
    }

    // ============ 跳跃 ============

    private _jump(): void {
        if (this._playerState === PlayerState.DEAD) return;
        if (!this._isGrounded) return;
        if (this._playerState === PlayerState.SLIDING) return;

        this._isGrounded = false;
        this._playerState = PlayerState.JUMPING;

        // 根据 JUMP_HEIGHT 和 JUMP_DURATION 计算初速度和重力
        // 公式：h = v0 * (t/2) - 0.5 * g * (t/2)^2，且 v0 = g * (t/2)
        // 简化：g = 8 * h / t^2，v0 = 4 * h / t
        const h = GameConfig.JUMP_HEIGHT;
        const t = GameConfig.JUMP_DURATION;
        this._gravity = (8 * h) / (t * t);
        this._jumpVelocity = (4 * h) / t;

        eventBus.emit(GameEvent.PLAYER_JUMP);
    }

    // ============ 滑行 ============

    private _slide(): void {
        if (this._playerState === PlayerState.DEAD) return;
        if (this._playerState === PlayerState.SLIDING) return;
        if (this._playerState === PlayerState.JUMPING) return;

        this._playerState = PlayerState.SLIDING;
        this._slideTimer = GameConfig.SLIDE_DURATION;

        const scaleRatio = GameConfig.PLAYER_SLIDE_HEIGHT / GameConfig.PLAYER_NORMAL_HEIGHT;
        this.node.setScale(1, scaleRatio, 1);

        eventBus.emit(GameEvent.PLAYER_SLIDE);
    }

    // ============ 输入处理 ============

    private _registerInput(): void {
        input.on(Input.EventType.KEY_DOWN, this._onKeyDown, this);
        input.on(Input.EventType.TOUCH_START, this._onTouchStart, this);
        input.on(Input.EventType.TOUCH_END, this._onTouchEnd, this);
    }

    private _unregisterInput(): void {
        input.off(Input.EventType.KEY_DOWN, this._onKeyDown, this);
        input.off(Input.EventType.TOUCH_START, this._onTouchStart, this);
        input.off(Input.EventType.TOUCH_END, this._onTouchEnd, this);
    }

    private _onKeyDown(event: EventKeyboard): void {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;

        switch (event.keyCode) {
            case KeyCode.KEY_A:
            case KeyCode.ARROW_LEFT:
                this._changeLane(-1);
                break;
            case KeyCode.KEY_D:
            case KeyCode.ARROW_RIGHT:
                this._changeLane(1);
                break;
            case KeyCode.KEY_W:
            case KeyCode.ARROW_UP:
            case KeyCode.SPACE:
                this._jump();
                break;
            case KeyCode.KEY_S:
            case KeyCode.ARROW_DOWN:
                this._slide();
                break;
        }
    }

    private _onTouchStart(event: EventTouch): void {
        const loc = event.getLocation();
        this._touchStartPos.set(loc.x, loc.y, 0);
        this._touchStartTime = Date.now();
    }

    private _onTouchEnd(event: EventTouch): void {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;

        const loc = event.getLocation();
        const dx = loc.x - this._touchStartPos.x;
        const dy = loc.y - this._touchStartPos.y;
        const dt = Date.now() - this._touchStartTime;

        if (dt > GameConfig.SWIPE_MAX_TIME) return;

        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        if (absDx < GameConfig.SWIPE_MIN_DISTANCE && absDy < GameConfig.SWIPE_MIN_DISTANCE) return;

        if (absDx > absDy) {
            this._changeLane(dx > 0 ? 1 : -1);
        } else {
            if (dy > 0) this._jump();
            else this._slide();
        }
    }

    // ============ 事件处理 ============

    private _registerEvents(): void {
        eventBus.on(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.on(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }

    private _unregisterEvents(): void {
        eventBus.off(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.off(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }

    private _onGameStart(): void {
        this.reset();
        this.startRunning();
    }

    private _onGameRestart(): void {
        this.reset();
        this.startRunning();
    }

    // ============ 碰撞回调 ============

    public onHitObstacle(): void {
        if (this._playerState === PlayerState.DEAD) return;
        eventBus.emit(GameEvent.PLAYER_HIT);
        this.die();
    }

    public onCollectCoin(): void {
        eventBus.emit(GameEvent.COIN_COLLECTED);
    }
}
