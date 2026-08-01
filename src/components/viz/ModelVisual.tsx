import type { VisualKind } from '../../data/models'
import RegressionPlayground from './RegressionPlayground'
import BoundaryPlayground from './BoundaryPlayground'
import KMeansPlayground from './KMeansPlayground'
import TreeDiagram from './TreeDiagram'
import NetworkPlayground from './NetworkPlayground'
import SequencePlayground from './SequencePlayground'
import GridWorldPlayground from './GridWorldPlayground'
import type { LiveData } from '../../lib/liveData'

export type { LiveData }

interface ModelVisualProps {
  visual: VisualKind
  variant: string
  seed: string
  onLiveData?: (data: LiveData) => void
}

export default function ModelVisual({ visual, variant, seed, onLiveData }: ModelVisualProps) {
  switch (visual) {
    case 'regression':
      return <RegressionPlayground seed={seed} onLiveData={onLiveData} />
    case 'boundary':
      return <BoundaryPlayground seed={seed} variant={variant as 'linear' | 'svm' | 'knn'} onLiveData={onLiveData} />
    case 'kmeans':
      return <KMeansPlayground seed={seed} onLiveData={onLiveData} />
    case 'tree':
      return <TreeDiagram seed={seed} onLiveData={onLiveData} />
    case 'network':
      return <NetworkPlayground seed={seed} variant={variant as 'mlp' | 'cnn' | 'gan'} onLiveData={onLiveData} />
    case 'sequence':
      return <SequencePlayground seed={seed} variant={variant as 'rnn' | 'attention'} onLiveData={onLiveData} />
    case 'gridworld':
      return <GridWorldPlayground seed={seed} variant={variant as 'qtable' | 'dqn' | 'policy' | 'actor-critic'} onLiveData={onLiveData} />
    default:
      return null
  }
}
