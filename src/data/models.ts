export type Category = 'ml' | 'dl' | 'rl'

export type VisualKind =
  | 'regression'
  | 'boundary'
  | 'kmeans'
  | 'tree'
  | 'network'
  | 'sequence'
  | 'gridworld'

export type ChartKind = 'curve' | 'bars'

export interface ModelMeta {
  slug: string
  name: string
  short: string
  category: Category
  tagline: string
  description: string
  bullets: string[]
  visual: VisualKind
  visualVariant: string
  chart: ChartKind
  chartVariant: string
  howTo: string
}

export const categoryMeta: Record<Category, { label: string; long: string; accent: string }> = {
  ml: { label: 'ML', long: 'Machine Learning', accent: 'var(--color-data-blue)' },
  dl: { label: 'DL', long: 'Deep Learning', accent: 'var(--color-violet)' },
  rl: { label: 'RL', long: 'Reinforcement Learning', accent: 'var(--color-lime)' },
}

export const models: ModelMeta[] = [
  {
    slug: 'linear-regression',
    name: 'Linear Regression',
    short: 'Linear Reg.',
    category: 'ml',
    tagline: 'Fit a straight line through the noise to predict a number.',
    description:
      'Linear Regression finds the straight line that best explains the relationship between an input and an output. It works by minimizing the squared distance between every point and the line, a quantity called mean squared error, one gradient step at a time.',
    bullets: ['Predicts continuous values, not categories', 'Optimized by minimizing squared error', 'The foundation every other model builds on'],
    visual: 'regression',
    visualVariant: 'linear',
    chart: 'curve',
    chartVariant: 'loss-down',
    howTo: 'Click the plot to drop a new point, drag existing points to move them, or click a point to delete it. Try the Low/Medium/High noise buttons to regenerate the data. The chart on the right tracks the real mean squared error of your current fit as you edit.',
  },
  {
    slug: 'logistic-regression',
    name: 'Logistic Regression',
    short: 'Logistic Reg.',
    category: 'ml',
    tagline: 'Draws a line to split two classes, dressed up in probability.',
    description:
      'Logistic Regression takes the idea of a straight line and squashes it through a sigmoid curve, turning it into a probability between 0 and 1. Anything above 0.5 falls on one side of the decision boundary, anything below falls on the other.',
    bullets: ['Outputs a probability, not just a label', 'Decision boundary is a straight line (or hyperplane)', 'Trained by minimizing log-loss'],
    visual: 'boundary',
    visualVariant: 'linear',
    chart: 'curve',
    chartVariant: 'sigmoid',
    howTo: 'Click anywhere on the plot to drop a test point — it gets classified by which side of the line it lands on. The marker on the sigmoid curve on the right jumps to show exactly how that point\'s position maps to a probability.',
  },
  {
    slug: 'decision-tree',
    name: 'Decision Tree',
    short: 'Dec. Tree',
    category: 'ml',
    tagline: 'A flowchart of yes/no questions that ends in an answer.',
    description:
      'A Decision Tree splits the data again and again, each time picking the question that separates the classes best. The result is a flowchart of if/else rules that anyone can read, at the cost of overfitting if it grows too deep.',
    bullets: ['Fully interpretable — you can read every split', 'Splits chosen to maximize information gain', 'Prone to overfitting without pruning or depth limits'],
    visual: 'tree',
    visualVariant: 'default',
    chart: 'bars',
    chartVariant: 'importance',
    howTo: 'Hover any node to trace the path of questions that leads to it. Switch between the Flowers/Spam filter datasets or collapse to 1 level to see how a shallower tree gets coarser — the feature importance bars on the right update to match.',
  },
  {
    slug: 'kmeans',
    name: 'K-Means Clustering',
    short: 'K-Means',
    category: 'ml',
    tagline: 'Groups unlabeled points by pulling them toward their nearest center.',
    description:
      'K-Means starts with a handful of random centroids and alternates between two steps: assign every point to its nearest centroid, then move each centroid to the average of its points. Repeat until nothing moves — those are your clusters.',
    bullets: ['Unsupervised — no labels required', 'You choose k, the number of clusters, up front', 'Converges by alternating assign → update steps'],
    visual: 'kmeans',
    visualVariant: 'default',
    chart: 'curve',
    chartVariant: 'inertia-down',
    howTo: 'Click empty space to add data points, pick how many clusters (k) to look for, then press Step to run one assign-and-update round. The inertia chart on the right plots the real value after every step you take.',
  },
  {
    slug: 'knn',
    name: 'K-Nearest Neighbors',
    short: 'KNN',
    category: 'ml',
    tagline: 'Classifies a point by taking a vote among its closest neighbors.',
    description:
      'K-Nearest Neighbors has no training phase at all — it just remembers the data. To classify a new point, it finds the k closest points in the training set and lets them vote on the label. Simple, but it gets slower as your dataset grows.',
    bullets: ['"Lazy" learner — no model is actually trained', 'Prediction cost grows with dataset size', 'Choice of k trades off bias and variance'],
    visual: 'boundary',
    visualVariant: 'knn',
    chart: 'bars',
    chartVariant: 'k-accuracy',
    howTo: 'Click to drop a test point and watch its k nearest neighbors light up and vote. Try the k=1/3/5 buttons and the Separable/Overlapping/Circular datasets — the accuracy-vs-k chart on the right is measured live from the actual points on your plot.',
  },
  {
    slug: 'svm',
    name: 'Support Vector Machine',
    short: 'SVM',
    category: 'ml',
    tagline: 'Finds the widest possible street between two classes.',
    description:
      'A Support Vector Machine looks for the decision boundary that leaves the biggest possible margin between classes. Only the closest points — the support vectors — actually matter; everything else could be deleted without changing the boundary at all.',
    bullets: ['Maximizes the margin between classes', 'Only support vectors influence the boundary', 'Kernels let it separate non-linear data'],
    visual: 'boundary',
    visualVariant: 'svm',
    chart: 'curve',
    chartVariant: 'margin',
    howTo: 'Click to test a point, or switch to Add point mode to place labeled training points of your own. Try the Separable/Overlapping/Circular datasets — the margin chart on the right compares the real computed margin across all three, highlighting whichever you\'re viewing.',
  },
  {
    slug: 'neural-network',
    name: 'Neural Network',
    short: 'MLP',
    category: 'dl',
    tagline: 'Layers of tiny decisions that combine into something smart.',
    description:
      'A Neural Network (multilayer perceptron) stacks layers of simple units, each a weighted sum passed through a non-linear activation. Stacked deep enough, these simple parts learn to approximate remarkably complex functions — the building block of everything in deep learning.',
    bullets: ['Universal function approximator, given enough width/depth', 'Learns via backpropagation + gradient descent', 'Non-linear activations are what make depth useful'],
    visual: 'network',
    visualVariant: 'mlp',
    chart: 'curve',
    chartVariant: 'loss-down',
    howTo: 'Press "Run forward pass" to watch activation light up layer by layer. Switch between Narrow/Wide/Deep shapes — a wider or deeper network converges differently, and the loss curve on the right updates to match.',
  },
  {
    slug: 'cnn',
    name: 'Convolutional Neural Network',
    short: 'CNN',
    category: 'dl',
    tagline: 'Slides small filters across an image to learn what matters.',
    description:
      'A CNN slides small learnable filters across an image, each one lighting up when it finds a pattern like an edge or a texture. Stacking these convolutions lets the network build from simple edges up to entire objects.',
    bullets: ['Filters share weights across the whole image', 'Early layers learn edges, deeper layers learn shapes/objects', 'Pooling shrinks the map while keeping the signal'],
    visual: 'network',
    visualVariant: 'cnn',
    chart: 'curve',
    chartVariant: 'accuracy-up',
    howTo: 'Press "Scan" to watch the filter slide across the image and build the feature map. Switch between 3×3 and 5×5 filters — a bigger filter changes how the accuracy curve on the right converges.',
  },
  {
    slug: 'rnn',
    name: 'Recurrent Neural Network',
    short: 'RNN / LSTM',
    category: 'dl',
    tagline: 'Reads a sequence one step at a time, carrying memory forward.',
    description:
      'An RNN processes a sequence step by step, passing a hidden state forward like a running memory of everything it has seen so far. LSTMs add gates that decide what to keep and what to forget, so that memory survives over longer sequences.',
    bullets: ['Hidden state carries context between time steps', 'LSTMs/GRUs fix vanishing-gradient issues in vanilla RNNs', 'Natural fit for text, audio, and time series'],
    visual: 'sequence',
    visualVariant: 'rnn',
    chart: 'curve',
    chartVariant: 'loss-down',
    howTo: 'Press "Replay" to watch the hidden state pulse forward through the sequence. Try the Short/Medium/Long example sentences — a longer sequence changes how the loss curve on the right settles.',
  },
  {
    slug: 'transformer',
    name: 'Transformer',
    short: 'Transformer',
    category: 'dl',
    tagline: 'Lets every token look at every other token at once.',
    description:
      'The Transformer replaces step-by-step recurrence with attention: every token compares itself against every other token in the sequence and decides how much to weigh each one. That parallelism is what makes today\'s large language models possible.',
    bullets: ['Self-attention replaces sequential recurrence entirely', 'Processes an entire sequence in parallel', 'Positional encodings restore the notion of order'],
    visual: 'sequence',
    visualVariant: 'attention',
    chart: 'bars',
    chartVariant: 'attention-weights',
    howTo: 'Click any token to see what it attends to, and try the three attention heads — each finds a different pattern (coreference, local neighbors, subject-tracking). The bar chart on the right always shows the real weights for whichever token and head you have selected.',
  },
  {
    slug: 'gan',
    name: 'Generative Adversarial Network',
    short: 'GAN',
    category: 'dl',
    tagline: 'Two networks locked in a forger-vs-detective contest.',
    description:
      'A GAN pits two networks against each other: a generator that tries to fake realistic data, and a discriminator that tries to catch the fakes. As they compete, the generator keeps improving until its fakes are indistinguishable from the real thing.',
    bullets: ['Generator and discriminator train in opposition', 'No labels needed for the generated samples', 'Notoriously tricky to train — balance is everything'],
    visual: 'network',
    visualVariant: 'gan',
    chart: 'curve',
    chartVariant: 'gan-loss',
    howTo: 'Press "Play round" to run one round of the contest — the generator either fools the discriminator or gets caught. Every round you play appends a real point to the generator-vs-discriminator loss chart on the right, so keep clicking to watch the contest play out.',
  },
  {
    slug: 'q-learning',
    name: 'Q-Learning',
    short: 'Q-Learning',
    category: 'rl',
    tagline: 'Learns the value of every action, in every state, by trial and error.',
    description:
      'Q-Learning keeps a table of how good each action is in each state — its Q-value — and updates that table after every step using the reward it just received plus its best guess about the future. Over enough episodes, the table converges to an optimal policy.',
    bullets: ['Model-free — learns purely from trial and error', 'Off-policy: learns the optimal policy while exploring', 'Q-table doesn\'t scale to huge state spaces'],
    visual: 'gridworld',
    visualVariant: 'qtable',
    chart: 'curve',
    chartVariant: 'reward-up',
    howTo: 'Click cells to place walls or cycle rewards (+10/−10), or try the Open/Maze/Shortcut presets. Press "Play episode" to run the agent along the current best path — its real reward for that run gets appended to the chart on the right.',
  },
  {
    slug: 'dqn',
    name: 'Deep Q-Network',
    short: 'DQN',
    category: 'rl',
    tagline: 'Swaps the Q-table for a neural net so it can scale.',
    description:
      'A Deep Q-Network replaces the Q-table with a neural network, so it can handle state spaces far too large to tabulate — like raw pixels. Tricks like experience replay and a target network keep training stable enough to actually converge.',
    bullets: ['A neural net approximates Q-values instead of a table', 'Experience replay breaks correlation between updates', 'Scales Q-learning to high-dimensional inputs like images'],
    visual: 'gridworld',
    visualVariant: 'dqn',
    chart: 'curve',
    chartVariant: 'reward-up-noisy',
    howTo: 'Click cells to place walls or cycle rewards, or try a scenario preset. Hover a cell to query the network\'s value estimate. Press "Play episode" to run the agent — its real reward for that run gets appended to the noisier chart on the right.',
  },
  {
    slug: 'policy-gradient',
    name: 'Policy Gradient',
    short: 'Policy Grad.',
    category: 'rl',
    tagline: 'Directly tweaks the policy to make good actions more likely.',
    description:
      'Instead of learning action values and picking the best one, Policy Gradient methods learn a policy directly — a function that outputs action probabilities. It nudges those probabilities up after good outcomes and down after bad ones.',
    bullets: ['Learns a stochastic policy directly, no value table', 'Works naturally with continuous action spaces', 'Higher variance, but handles randomness gracefully'],
    visual: 'gridworld',
    visualVariant: 'policy',
    chart: 'curve',
    chartVariant: 'return-up',
    howTo: 'Click cells to place walls or cycle rewards — watch the policy arrows re-point toward the goal. Press "Play episode" to follow the arrows; the real return for that run gets appended to the chart on the right.',
  },
  {
    slug: 'actor-critic',
    name: 'Actor-Critic',
    short: 'Actor-Critic',
    category: 'rl',
    tagline: 'One network acts, another critiques, together they learn faster.',
    description:
      'Actor-Critic combines both ideas: an actor that decides which action to take, and a critic that estimates how good that action turned out to be. The critic\'s feedback lowers the variance of the actor\'s updates, so learning is faster and steadier.',
    bullets: ['Actor picks actions, critic evaluates them', 'Lower variance than pure policy gradient', 'Basis for modern methods like PPO and A3C'],
    visual: 'gridworld',
    visualVariant: 'actor-critic',
    chart: 'curve',
    chartVariant: 'dual-loss',
    howTo: 'Click cells to place walls or cycle rewards — arrows are the actor\'s policy, numbers are the critic\'s value. Press "Play episode" to run it; the real outcome for that run appends new points to the actor/critic loss chart on the right.',
  },
]

export const modelBySlug = (slug: string) => models.find((m) => m.slug === slug)
export const modelsByCategory = (cat: Category) => models.filter((m) => m.category === cat)
