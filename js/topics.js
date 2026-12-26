/* Which topic, part and level every question belongs to.
   Topic: [name, parts]. Part: [name, Basics, Standard, Challenge], as workbook question numbers.
   To move a question, move its number to another list. */
window.TOPICS = {
la: [
  ["Vectors & Subspaces", [
    ["Linear independence and span", [59, 163], [35, 98], [90]],
    ["Subspaces", [74, 72], [88, 159, 143], []],
    ["Basis and dimension", [181, 92], [187, 146, 127], [170]],
  ]],
  ["Matrices & Rank", [
    ["Matrix products and special matrices", [34, 44, 198], [55, 121, 126, 101, 165, 128], [38, 180, 164, 174]],
    ["Rank", [1, 142, 189, 173], [28, 148, 20, 144, 110, 149], [182, 104]],
  ]],
  ["Systems of Linear Equations", [
    ["Row reduction and pivots", [58, 68], [6, 36, 41], [151, 67, 124]],
    ["LU decomposition", [22], [48, 91], []],
    ["Finding the solutions of a system", [2, 84, 3], [147, 30, 183, 108], [57]],
    ["Predicting solutions from rank", [27, 120, 204], [85, 99, 152, 200, 171, 205], [46, 79, 157, 167, 10, 201, 202]],
    ["Null space, column space and rank–nullity", [122, 140, 191], [5, 154, 64, 105, 150], [153, 49, 185]],
  ]],
  ["Determinants & Inverse", [
    ["Determinants", [203], [51, 135, 129, 106], [197]],
    ["Inverse and invertibility", [12, 102, 26], [23, 188, 155, 76], [186, 176, 18]],
  ]],
  ["Linear Transformations", [
    ["Linear maps and their matrices", [133, 45], [138, 137, 116], [37, 40]],
    ["One-to-one and onto", [115], [139], [32]],
  ]],
  ["Orthogonality & Projections", [
    ["Dot products and orthonormal vectors", [4, 178], [177, 75, 47], [130, 175, 194]],
    ["Projections", [24, 83, 169], [7, 95, 73, 56, 141, 60, 31, 78, 193], [11, 25, 63, 21, 97]],
  ]],
  ["Eigenvalues & Eigenvectors", [
    ["Finding eigenvalues and eigenvectors", [8, 29, 195, 158], [16, 94, 39, 65], [100]],
    ["Trace, determinant and special eigenvalues", [15, 118], [132, 109, 119, 162], [123, 134, 196]],
    ["Diagonalization and symmetric matrices", [160, 114, 199], [13, 77], [168, 52, 107]],
    ["Quadratic forms and definiteness", [66], [136, 111], [166, 184]],
  ]],
  ["Singular Value Decomposition", [
    ["Singular values", [50, 9, 86], [82, 190, 81, 80, 125, 14, 89, 71], [54, 61, 87, 112]],
    ["The factors U, Σ and V", [113, 53, 117], [19, 131, 33, 93, 62, 69, 42, 161], [17, 43, 70, 96, 103, 145, 156, 172, 179, 192]],
  ]],
],
ps: [
  ["Counting & Basic Probability", [
    ["Events and the rules of probability", [55, 1, 12, 192, 182], [71, 79, 23], [53, 183, 120]],
    ["Counting: permutations and combinations", [70, 170, 194], [134, 228, 54, 29], []],
    ["Independent trials", [191, 174], [127, 72, 155, 31], [181, 153, 230]],
  ]],
  ["Conditional Probability & Bayes", [
    ["Conditional probability and independence", [3, 7, 131, 49, 117], [5, 74, 212, 76, 27, 215, 101], [266, 36]],
    ["Total probability and Bayes’ theorem", [132, 78, 220, 138], [15, 241, 35, 43, 209, 252, 261, 232, 20, 77, 139], [125, 151, 145, 211, 187, 196, 193, 219, 218]],
    ["Chain rule and conditional independence", [225], [207, 222, 40], [206, 195, 123]],
  ]],
  ["Random Variables", [
    ["PMF, PDF and CDF", [44, 16, 28, 262, 148], [106, 103, 213, 205, 108, 8, 82, 119, 141, 236, 210, 143, 171, 90], [122, 245, 95, 186, 247]],
    ["Expectation", [2, 156, 177, 221], [11, 144, 60, 100, 246, 32, 325, 22], [21, 41, 216, 229, 263, 34, 109]],
    ["Variance", [217, 223, 98], [75, 73, 233, 204, 121, 202, 17, 239], [164, 87, 58]],
    ["Functions of random variables", [111], [234, 69, 161, 160, 203, 208, 37], [168, 173, 179]],
    ["Entropy", [13], [], []],
  ]],
  ["Common Distributions", [
    ["Bernoulli, binomial and geometric", [10, 47], [48, 61, 249, 253, 93, 169, 190], [128, 254, 113]],
    ["Poisson", [264, 284, 39], [25, 99, 157], []],
    ["Uniform", [158, 150, 9], [214, 124], [135, 97]],
    ["Exponential and gamma", [184, 63, 105], [26, 180, 260, 104, 172, 198, 163], [68, 226, 242, 118, 243]],
    ["Normal and chi-square", [57, 129, 133], [65, 259, 267, 66], [110, 251, 250, 4, 240, 176]],
  ]],
  ["Joint Distributions", [
    ["Joint and marginal distributions", [30, 154, 201], [24, 197, 238, 146, 126, 84, 38, 46], [112, 96]],
    ["Conditional distributions and expectation", [92, 85], [6, 18, 200, 137, 142, 178, 130, 324, 116], [115, 224, 19, 189, 231, 268, 269]],
    ["Covariance and correlation", [86, 81, 165], [14, 235, 50, 80, 102, 162, 167, 152, 248, 188], [91, 140, 255, 256, 45, 175, 237, 59, 147]],
  ]],
  ["Statistics & Sampling", [
    ["Describing data", [199, 114, 159], [64, 33, 227], []],
    ["Sample mean, sample variance and estimators", [83, 94, 287], [89, 136, 302], [67, 271, 52, 282, 283]],
    ["Central limit theorem", [149, 281], [244, 278, 276, 274, 277, 42], [272, 273, 275, 279, 280]],
  ]],
  ["Confidence Intervals", [
    ["Reading and building intervals", [285, 286, 290, 88, 291], [289, 293, 292, 295, 296, 288, 304], [107, 300, 301, 299]],
    ["How large a sample do you need?", [294], [297, 303], [298]],
  ]],
  ["Hypothesis Testing", [
    ["p-values, errors and decisions", [311, 310, 313], [312, 314], [56, 166]],
    ["z-tests", [307, 305, 306], [51, 315, 316, 317, 257, 320, 321], [308, 309]],
    ["t-tests and chi-square tests", [185], [318, 319, 270, 258], [322, 62, 265, 323]],
  ]],
],
ml: [
  ["Machine Learning Foundations", [
    ["Models, loss and accuracy", [106, 7, 45], [40, 306, 30], []],
    ["Linear classifiers", [3], [206], [34, 44]],
  ]],
  ["Optimization", [
    ["Gradient descent", [6], [42, 112, 47], [61]],
    ["Convexity and constraints", [], [309], [291]],
  ]],
  ["Linear Regression", [
    ["Least squares", [172, 64, 252, 221], [133, 125, 194, 62, 105, 113, 114], [139, 170, 132]],
    ["Gradient descent for regression", [174, 175], [154, 155], [285]],
    ["Ridge and lasso", [53, 229, 196, 43], [15, 23, 152, 247, 248, 11, 147, 58, 102, 56, 59], [35, 60, 167, 207]],
  ]],
  ["Evaluating Models", [
    ["Overfitting, bias and variance", [293, 284], [136, 20, 191], [232]],
    ["Cross-validation", [95, 94, 96, 176, 177, 98], [2, 97, 99, 103, 254, 39], [100, 161, 290, 19]],
  ]],
  ["k-Nearest Neighbours", [
    ["Predicting with neighbours", [66, 72, 73, 156, 162], [141, 120, 78, 214, 215, 75, 76, 70, 104], [74, 77]],
    ["Choosing k and measuring error", [166, 67, 68], [190, 71, 115, 128, 241, 69], [5, 157, 158, 165]],
  ]],
  ["MLE, MAP & Bayesian Estimation", [
    ["Maximum likelihood", [138, 109, 121], [122, 134], [204]],
    ["Priors, MAP and Bayesian estimates", [131], [211, 235, 261, 135, 220], [110, 137, 281]],
  ]],
  ["Naive Bayes", [
    ["Generative models and Bayes’ rule", [140, 108, 116], [129, 127, 119], [24]],
    ["Training and predicting with Naive Bayes", [256, 123, 124], [18, 37, 153, 159, 160, 183, 184, 287, 288, 289, 237, 143, 144], [245, 223]],
    ["Smoothing and counting parameters", [150], [148, 185, 186], [198, 163]],
  ]],
  ["Logistic Regression", [
    ["The sigmoid and probabilities", [51, 189, 238], [249, 250, 258, 192, 210], [282]],
    ["Training and the decision boundary", [14, 52], [8, 54, 224, 57, 63], [55, 29, 65]],
    ["Comparing loss functions", [272, 273, 274, 275], [276], []],
  ]],
  ["Perceptron", [
    ["The update rule", [12], [286, 263, 9], [36, 234, 259, 10]],
    ["When does it converge?", [200], [225, 208], [187, 242]],
  ]],
  ["Support Vector Machines", [
    ["Hard margin", [86, 82, 260, 217], [251, 16, 93, 226, 292, 255, 240, 209, 239, 264], [92, 88, 205]],
    ["Soft margin and the role of C", [84, 79, 26, 87], [85, 80, 81, 83, 89, 4, 17, 90, 188], [91, 41, 265, 101]],
    ["Slack, support vectors and the dual", [266, 267, 268, 294, 295], [269, 270, 271, 212, 213, 296, 21], [199, 233, 243, 202, 195]],
  ]],
  ["Decision Trees", [
    ["How a tree makes decisions", [142, 130], [107, 126, 173, 33], [164, 171, 49]],
    ["Entropy and information gain", [111, 230, 32, 149, 168, 169], [145, 146, 203, 151, 222, 178, 179, 180, 181, 182], [216, 262]],
  ]],
  ["Neural Networks", [
    ["Forward pass", [227, 228], [25, 236], [246]],
    ["Parameters and activations", [193, 277], [278], []],
  ]],
  ["Clustering", [
    ["k-means", [283, 13, 231], [303, 304, 307, 201, 38, 244, 257], [28, 50, 297, 308]],
    ["Hierarchical clustering", [], [27], [48]],
  ]],
  ["Principal Component Analysis", [
    ["Principal components and variance", [197, 1, 253, 219], [117, 118, 279, 310, 218], [299, 300, 298, 305, 46]],
    ["Projection and reconstruction", [301, 302], [22, 31], [280]],
  ]],
],
};
