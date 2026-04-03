import { _decorator, Component, Label } from 'cc';
import { GameManager } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * MenuUI - 主菜单界面
 * 显示游戏标题、最高分、开始按钮
 */
@ccclass('MenuUI')
export class MenuUI extends Component {

    @property(Label)
    highScoreLabel: Label | null = null;

    @property(Label)
    totalCoinsLabel: Label | null = null;

    onEnable() {
        this._updateDisplay();
    }

    private _updateDisplay(): void {
        if (this.highScoreLabel && GameManager.instance) {
            this.highScoreLabel.string = `Best: ${GameManager.instance.highScore}`;
        }
        if (this.totalCoinsLabel && GameManager.instance) {
            this.totalCoinsLabel.string = `Coins: ${GameManager.instance.totalCoins}`;
        }
    }

    /** 按钮回调：开始游戏 */
    public onStartClick(): void {
        if (GameManager.instance) {
            GameManager.instance.startGame();
        }
    }
}
