import { ThemeMode, UrgencyColorTokens } from '../theme/tokens';
import { TreeStyle } from './rewards';
import { evaluateVividProgress } from './vividProgress';

export interface TreeSourceTask {
  id: string;
  title: string;
  startAt: number;
  deadlineAt: number;
  progress: number;
  isCompleted: boolean;
  subtasks: Array<{
    id: string;
    taskId: string;
    title: string;
    startAt: number;
    deadlineAt: number;
    progress: number;
    isCompleted: boolean;
  }>;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface TreeBudNode {
  id: string;
  taskId: string;
  title: string;
  x: number;
  y: number;
  progress: number;
  bloomStage: 'seed' | 'sprouting' | 'blooming' | 'radiant';
  radius: number;
  tokens: UrgencyColorTokens;
}

export interface TreeBranchNode {
  taskId: string;
  title: string;
  path: string;
  strokeWidth: number;
  side: 'left' | 'right';
  progress: number;
  tokens: UrgencyColorTokens;
  buds: TreeBudNode[];
}

export interface CanopyParticle {
  id: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
}

export interface LivingTreeLayout {
  width: number;
  height: number;
  trunkPath: string;
  trunkStrokeColor: string;
  canopyCenter: Point2D;
  branches: TreeBranchNode[];
  particles: CanopyParticle[];
  completedTaskCount: number;
}

function evalCubicBezier(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

/**
 * Pure procedural layout mapping hierarchical tasks & subtasks to organic
 * SVG cubic-Bezier branches, blooming buds, and canopy fireflies/petals.
 */
export function generateLivingTreeLayout(
  tasks: TreeSourceTask[],
  themeMode: ThemeMode,
  treeStyle: TreeStyle = 'starlight-banyan',
  width = 320,
  height = 230,
  now = Date.now()
): LivingTreeLayout {
  const cx = width / 2;
  const groundY = height - 24;
  const crownY = 46;

  // Trunk rises gracefully with slight organic curve
  const trunkTopOffset = treeStyle === 'willow' ? 6 : treeStyle === 'sakura' ? -6 : 2;
  const trunkPath = `M ${cx} ${groundY} C ${cx - 10} ${groundY - 46}, ${cx + trunkTopOffset} ${crownY + 60}, ${cx + trunkTopOffset * 0.5} ${crownY + 14}`;

  const trunkStrokeColor =
    themeMode === 'dark-dreamy'
      ? treeStyle === 'sakura'
        ? '#584B7A'
        : '#4A4370'
      : treeStyle === 'sakura'
        ? '#7D635B'
        : '#6F5B4B';

  // Prioritize active tasks + most recent completed tasks (up to 6 branches so canopy stays airy)
  const visibleTasks = [...tasks]
    .sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted) || a.deadlineAt - b.deadlineAt)
    .slice(0, 6);

  const branches: TreeBranchNode[] = visibleTasks.map((task, idx) => {
    const side: 'left' | 'right' = idx % 2 === 0 ? 'left' : 'right';
    const tierIndex = Math.floor(idx / 2); // 0 = lower, 1 = mid, 2 = upper
    const dir = side === 'left' ? -1 : 1;

    const anchorY = groundY - 62 - tierIndex * 36;
    const p0: Point2D = { x: cx + dir * 2, y: anchorY };

    const reachX = (86 - tierIndex * 14) * (treeStyle === 'willow' ? 1.12 : 1);
    const liftY =
      treeStyle === 'willow'
        ? -14 + tierIndex * 4
        : treeStyle === 'sakura'
          ? 34 + tierIndex * 8
          : 26 + tierIndex * 6;

    const p3: Point2D = {
      x: cx + dir * reachX,
      y: Math.max(28, anchorY - liftY),
    };

    const p1: Point2D = {
      x: cx + dir * (reachX * 0.38),
      y: anchorY - (treeStyle === 'willow' ? 28 : 18),
    };

    const p2: Point2D = {
      x: cx + dir * (reachX * 0.72),
      y: p3.y + (treeStyle === 'willow' ? -18 : 10),
    };

    const path = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;

    const taskVivid = evaluateVividProgress(
      { progress: task.progress, startAt: task.startAt, deadlineAt: task.deadlineAt, now },
      themeMode
    );

    const subSource =
      task.subtasks.length > 0
        ? task.subtasks
        : [
            {
              id: task.id,
              taskId: task.id,
              title: task.title,
              startAt: task.startAt,
              deadlineAt: task.deadlineAt,
              progress: task.progress,
              isCompleted: task.isCompleted,
            },
          ];

    const buds: TreeBudNode[] = subSource.map((sub, subIdx) => {
      const t =
        subSource.length === 1
          ? 0.92
          : 0.38 + (subIdx / (subSource.length - 1)) * 0.56;
      const pt = evalCubicBezier(p0, p1, p2, p3, t);
      // Slight alternating perpendicular lift so buds hug the branch naturally
      const budOffset = (subIdx % 2 === 0 ? -1 : 1) * 5;
      const subVivid = evaluateVividProgress(
        { progress: sub.progress, startAt: sub.startAt, deadlineAt: sub.deadlineAt, now },
        themeMode
      );

      const bloomStage: TreeBudNode['bloomStage'] =
        sub.progress >= 100
          ? 'radiant'
          : sub.progress >= 75
            ? 'blooming'
            : sub.progress >= 25
              ? 'sprouting'
              : 'seed';

      const radius =
        bloomStage === 'radiant'
          ? 9
          : bloomStage === 'blooming'
            ? 7.5
            : bloomStage === 'sprouting'
              ? 6.2
              : 4.8;

      return {
        id: sub.id,
        taskId: task.id,
        title: sub.title,
        x: pt.x,
        y: pt.y + budOffset,
        progress: sub.progress,
        bloomStage,
        radius,
        tokens: subVivid.tokens,
      };
    });

    return {
      taskId: task.id,
      title: task.title,
      path,
      strokeWidth: Math.max(3, 5.5 - tierIndex * 0.9),
      side,
      progress: task.progress,
      tokens: taskVivid.tokens,
      buds,
    };
  });

  // Completed tasks & completed subtasks permanently enrich the canopy with fireflies / petals
  const completedTaskCount = tasks.filter((t) => t.progress >= 100 || t.isCompleted).length;
  const completedSubCount = tasks.reduce(
    (sum, t) => sum + t.subtasks.filter((s) => s.progress >= 100).length,
    0
  );
  const particleCount = Math.min(18, 4 + completedTaskCount * 4 + completedSubCount * 2);

  const particlePalette =
    themeMode === 'dark-dreamy'
      ? ['#5EEAD4', '#C4B5FD', '#FDE68A', '#7DD3FC']
      : ['#F4A261', '#E9C46A', '#F29CB8', '#81B29A'];

  const particles: CanopyParticle[] = Array.from({ length: particleCount }, (_, i) => {
    const angle = i * 2.39996; // Golden angle distribution across canopy
    const dist = 26 + ((i * 19) % 78);
    const px = cx + Math.cos(angle) * dist * 1.25;
    const py = crownY + 46 + Math.sin(angle) * dist * 0.62;
    return {
      id: `pt_${i}`,
      x: Math.max(18, Math.min(width - 18, px)),
      y: Math.max(16, Math.min(groundY - 26, py)),
      size: 2.2 + (i % 3) * 0.9,
      opacity: 0.45 + (i % 4) * 0.14,
      color: particlePalette[i % particlePalette.length],
    };
  });

  return {
    width,
    height,
    trunkPath,
    trunkStrokeColor,
    canopyCenter: { x: cx, y: crownY + 40 },
    branches,
    particles,
    completedTaskCount,
  };
}
