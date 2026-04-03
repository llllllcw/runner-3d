import { _decorator, Component } from 'cc';
import { GameManager } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * PauseUI - 暂停界面
 * 提供继续游戏和返回主菜单选项
 */
@ccclass('PauseUI')
export class PauseUI extends Component {

    /** 按钮回调：继续游戏 */
    public onResumeClick(): void {
        if (GameManager.instance) {
            GameManager.instance.resumeGame();
        }
    }

    /** 按钮回调：返回主菜单 */
    public onMenuClick(): void {
        if (GameManager.instance) {
            GameManager.instance.backToMenu();
        }
    }
}
