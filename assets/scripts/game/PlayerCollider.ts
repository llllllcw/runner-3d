import { _decorator, Component, Node, Vec3 } from 'cc';
import { GameConfig, PlayerState } from '../utils/Constants';
import { GameManager } from '../manager/GameManager';
import { PlayerController } from './PlayerController';

const { ccclass, property } = _decorator;

/**
 * PlayerCollider - 角色碰撞检测（距离检测 + Y 轴判断）
 * 
 * 碰撞规则：
 * - low_obstacle（低障碍，高度约 1.0）：角色 Y > 1.0 时可跳过
 * - high_obstacle（高障碍，横杆在 Y≈1.8）：角色滑行时（高度缩小）可滑过
 * - coin：角色在 XZ 范围内即可收集
 */
@ccclass('PlayerCollider')
export class PlayerCollider extends Component {

    @property(PlayerController)
    playerController: PlayerController | null = null;

    @property(Node)
    obstacleContainer: Node | null = null;

    @property(Node)
    coinContainer: Node | null = null;

    /** 碰撞检测范围 */
    private _hitRangeX: number = 1.0;
    private _hitRangeZ: number = 0.8;
    private _coinRange: number = 1.5;

    /** 低障碍物高度（跳过这个高度就安全） */
    private _lowObstacleHeight: number = 1.0;
    /** 高障碍物横杆底部 Y（滑行低于这个高度就安全） */
    private _highObstacleBottomY: number = 1.55;

    update(dt: number) {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;
        if (!this.playerController) return;

        const playerPos = this.node.worldPosition;
        const playerState = this.playerController.playerState;

        if (this.obstacleContainer) {
            this._checkObstacles(playerPos, playerState);
        }
        if (this.coinContainer) {
            this._checkCoins(playerPos);
        }
    }

    private _checkObstacles(playerPos: Readonly<Vec3>, playerState: PlayerState): void {
        const children = this.obstacleContainer!.children;
        for (let i = 0; i < children.length; i++) {
            const obs = children[i];
            if (!obs.active) continue;

            const obsPos = obs.worldPosition;
            const dx = Math.abs(playerPos.x - obsPos.x);
            const dz = Math.abs(playerPos.z - obsPos.z);

            // XZ 范围检测
            if (dx >= this._hitRangeX || dz >= this._hitRangeZ) continue;

            // Y 轴判断：根据障碍物类型决定是否能通过
            const isLow = obs.name.toLowerCase().includes('low');
            const isHigh = obs.name.toLowerCase().includes('high');

            if (isLow) {
                // 低障碍：角色 Y 足够高则跳过
                if (playerPos.y > this._lowObstacleHeight) {
                    continue; // 安全跳过
                }
            }

            if (isHigh) {
                // 高障碍（横杆）：角色在滑行状态（身体缩小）则滑过
                if (playerState === PlayerState.SLIDING) {
                    continue; // 安全滑过
                }
            }

            // 未通过任何豁免条件 → 碰撞
            console.log(`[PlayerCollider] Hit ${obs.name}, playerY=${playerPos.y.toFixed(2)}, state=${playerState}`);
            this.playerController!.onHitObstacle();
            return;
        }
    }

    private _checkCoins(playerPos: Readonly<Vec3>): void {
        const children = this.coinContainer!.children;
        for (let i = 0; i < children.length; i++) {
            const coin = children[i];
            if (!coin.active) continue;

            const coinPos = coin.worldPosition;
            const dx = Math.abs(playerPos.x - coinPos.x);
            const dz = Math.abs(playerPos.z - coinPos.z);

            if (dx < this._coinRange && dz < this._coinRange) {
                this.playerController!.onCollectCoin();
                coin.active = false;
            }
        }
    }
}
