import { _decorator, Component } from 'cc';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * ScoreTracker - 分数与距离追踪器
 * 负责：
 * 1. 实时追踪当前分数和距离
 * 2. 格式化分数显示
 * 3. 里程碑事件（每 X 米触发一次难度提升提示等）
 */
@ccclass('ScoreTracker')
export class ScoreTracker extends Component {

    /** 里程碑间距（每跑多少米触发一次） */
    @property
    milestoneInterval: number = 500;

    private _lastMilestone: number = 0;

    onLoad() {
        eventBus.on(GameEvent.DISTANCE_UPDATE, this._onDistanceUpdate, this);
        eventBus.on(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.on(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }

    onDestroy() {
        eventBus.off(GameEvent.DISTANCE_UPDATE, this._onDistanceUpdate, this);
        eventBus.off(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.off(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }

    // ============ 公共方法 ============

    /** 获取格式化的分数字符串 */
    public static formatScore(score: number): string {
        return Math.floor(score).toString().padStart(6, '0');
    }

    /** 获取格式化的距离字符串 */
    public static formatDistance(distance: number): string {
        if (distance >= 1000) {
            return (distance / 1000).toFixed(1) + ' km';
        }
        return Math.floor(distance) + ' m';
    }

    // ============ 私有方法 ============

    private _onDistanceUpdate(distance: number): void {
        // 检查里程碑
        const currentMilestone = Math.floor(distance / this.milestoneInterval);
        if (currentMilestone > this._lastMilestone) {
            this._lastMilestone = currentMilestone;
            eventBus.emit(GameEvent.DIFFICULTY_UP, {
                milestone: currentMilestone * this.milestoneInterval,
                difficulty: GameManager.instance.difficulty,
                speed: GameManager.instance.currentSpeed,
            });
        }
    }

    private _onGameStart(): void {
        this._lastMilestone = 0;
    }

    private _onGameRestart(): void {
        this._lastMilestone = 0;
    }
}
