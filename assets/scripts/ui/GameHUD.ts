import { _decorator, Component, Label } from 'cc';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';
import { ScoreTracker } from '../game/ScoreTracker';

const { ccclass, property } = _decorator;

/**
 * GameHUD - 游戏中的 HUD
 * 显示当前分数、金币数、距离
 */
@ccclass('GameHUD')
export class GameHUD extends Component {

    @property(Label)
    scoreLabel: Label | null = null;

    @property(Label)
    coinLabel: Label | null = null;

    @property(Label)
    distanceLabel: Label | null = null;

    onLoad() {
        eventBus.on(GameEvent.SCORE_UPDATE, this._onScoreUpdate, this);
        eventBus.on(GameEvent.COIN_UPDATE, this._onCoinUpdate, this);
        eventBus.on(GameEvent.DISTANCE_UPDATE, this._onDistanceUpdate, this);
    }

    onDestroy() {
        eventBus.off(GameEvent.SCORE_UPDATE, this._onScoreUpdate, this);
        eventBus.off(GameEvent.COIN_UPDATE, this._onCoinUpdate, this);
        eventBus.off(GameEvent.DISTANCE_UPDATE, this._onDistanceUpdate, this);
    }

    onEnable() {
        this._resetDisplay();
    }

    /** 按钮回调：暂停游戏 */
    public onPauseClick(): void {
        if (GameManager.instance) {
            GameManager.instance.pauseGame();
        }
    }

    // ============ 私有方法 ============

    private _resetDisplay(): void {
        if (this.scoreLabel) this.scoreLabel.string = '000000';
        if (this.coinLabel) this.coinLabel.string = '0';
        if (this.distanceLabel) this.distanceLabel.string = '0 m';
    }

    private _onScoreUpdate(score: number): void {
        if (this.scoreLabel) {
            this.scoreLabel.string = ScoreTracker.formatScore(score);
        }
    }

    private _onCoinUpdate(coins: number): void {
        if (this.coinLabel) {
            this.coinLabel.string = coins.toString();
        }
    }

    private _onDistanceUpdate(distance: number): void {
        if (this.distanceLabel) {
            this.distanceLabel.string = ScoreTracker.formatDistance(distance);
        }
    }
}
