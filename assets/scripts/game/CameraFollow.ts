import { _decorator, Component, Node, Vec3 } from 'cc';

const { ccclass, property } = _decorator;

/**
 * CameraFollow - 摄像机跟随组件（极简可靠版）
 * 
 * 不依赖事件系统，直接在 lateUpdate 中跟随 target。
 * 摄像机在角色后上方，角色沿 -Z 前进，摄像机在 +Z 方向跟随。
 */
@ccclass('CameraFollow')
export class CameraFollow extends Component {

    @property(Node)
    target: Node | null = null;

    /** 摄像机在角色后方的距离 */
    @property
    distance: number = 12;

    /** 摄像机高度 */
    @property
    height: number = 8;

    /** 看向角色时的 Y 偏移 */
    @property
    lookAtHeight: number = 1.0;

    /** 跟随速度 (0-1, 越大越紧) */
    @property({ range: [0.01, 1, 0.01] })
    followSpeed: number = 0.5;

    private _targetPos: Vec3 = new Vec3();
    private _cameraPos: Vec3 = new Vec3();
    private _lookPos: Vec3 = new Vec3();

    lateUpdate(dt: number) {
        if (!this.target) return;

        const tp = this.target.worldPosition;

        // 摄像机目标位置：角色后方（+Z）、上方（+Y）
        this._targetPos.set(tp.x, tp.y + this.height, tp.z + this.distance);

        // 帧率无关平滑插值
        const t = 1 - Math.pow(1 - this.followSpeed, dt * 60);

        // 当前位置
        const cp = this.node.worldPosition;
        Vec3.lerp(this._cameraPos, cp, this._targetPos, t);
        this.node.setWorldPosition(this._cameraPos);

        // 看向角色
        this._lookPos.set(tp.x, tp.y + this.lookAtHeight, tp.z);
        this.node.lookAt(this._lookPos);
    }
}
