import fs from 'node:fs'

const version = process.argv[2]

if (!version) {
  console.error('Expected a release version, for example: node update-k8s-image.mjs 1.2.3')
  process.exit(1)
}

const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const deploymentPath = new URL('../k8s/deployment.yaml', import.meta.url)
const image = `${packageJson.config.containerImage}:${version}`
const deployment = fs.readFileSync(deploymentPath, 'utf8')
const imagePattern = /(image:\s+)(\S+)/

if (!imagePattern.test(deployment)) {
  console.error('Could not find an image reference to update in k8s/deployment.yaml')
  process.exit(1)
}

const nextDeployment = deployment.replace(imagePattern, `$1${image}`)

fs.writeFileSync(deploymentPath, nextDeployment)
console.log(`Updated Kubernetes image to ${image}`)
