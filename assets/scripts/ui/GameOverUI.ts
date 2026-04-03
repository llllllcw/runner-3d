import { _decorator, Component, Label } from 'cc';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * GameOverUI - 游戏结算界面
 * 显示最终分数、金币、距离，最高分
 * 提供重试和返回主菜单选项
 */
@ccclass('GameOverUI')
export class GameOverUI extends Component {

    @property(Label)
    finalScoreLabel: Label | null = null;

    @property(Label)
    finalCoinsLabel: Label | null = null;

    @property(Label)
    finalDistanceLabel: Label | null = null;

    @property(Label)
    highScoreLabel: Label | null = null;

    @property(Label)
    newHighScoreLabel: Label | null = null;

    private _isNewHighScore: boolean = false;

    onLoad() {
        eventBus.on(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.on(GameEvent.NEW_HIGH_SCORE, this._onNewHighScore, this);
    }

    onDestroy() {
        eventBus.off(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.off(GameEvent.NEW_HIGH_SCORE, this._onNewHighScore, this);
    }

    onEnable() {
        // 每次显示时更新
        if (this.newHighScoreLabel) {
            this.newHighScoreLabel.node.active = this._isNewHighScore;
        }
    }

    /** 按钮回调：重新开始 */
    public onRestartClick(): void {
        this._isNewHighScore = false;
        if (GameManager.instance) {
            GameManager.instance.restartGame();
        }
    }

    /** 按钮回调：返回主菜单 */
    public onMenuClick(): void {
        this._isNewHighScore = false;
        if (GameManager.instance) {
            GameManager.instance.backToMenu();
        }
    }

    // ============ 私有方法 ============

    private _onGameOver(data: { score: number; coins: number; distance: number; highScore: number }): void {
        if (this.finalScoreLabel) {
            this.finalScoreLabel.string = data.score.toString();
        }
        if (this.finalCoinsLabel) {
            this.finalCoinsLabel.string = data.coins.toString();
        }
        if (this.finalDistanceLabel) {
            this.finalDistanceLabel.string = Math.floor(data.distance) + ' m';
        }
        if (this.highScoreLabel) {
            this.highScoreLabel.string = `Best: ${data.highScore}`;
        }
    }

    private _onNewHighScore(): void {
        this._isNewHighScore = true;
    }
}
