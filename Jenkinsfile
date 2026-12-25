pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(false)
    }

    parameters {
        booleanParam(
            name: 'PUSH_IMAGES',
            defaultValue: false,
            description: 'Publier les images Docker après les tests'
        )
        booleanParam(
            name: 'DEPLOY_K8S',
            defaultValue: false,
            description: 'Déployer les images sur Kubernetes après publication'
        )
        string(
            name: 'IMAGE_NAMESPACE',
            defaultValue: 'shopflow',
            description: 'Nom d’utilisateur Docker Hub uniquement, par exemple ouzziki'
        )
    }

    environment {
        IMAGE_TAG = "v${BUILD_NUMBER}"
    }

    stages {
        stage('Initialize parameters') {
            steps {
                script {
                    def namespace = params.IMAGE_NAMESPACE.trim()
                    if (!(namespace ==~ /[a-z0-9]+(?:[._-][a-z0-9]+)*/)) {
                        error("IMAGE_NAMESPACE invalide: '${params.IMAGE_NAMESPACE}'. Utiliser uniquement un nom Docker Hub, par exemple 'ouzziki', sans espace ni slash.")
                    }
                    env.IMAGE_NAMESPACE = namespace
                    env.CATALOGUE_IMAGE = "${namespace}/catalogue:${env.IMAGE_TAG}"
                    env.PANIER_IMAGE = "${namespace}/panier:${env.IMAGE_TAG}"
                    env.COMMANDES_IMAGE = "${namespace}/commandes:${env.IMAGE_TAG}"
                    env.FRONTEND_IMAGE = "${namespace}/frontend:${env.IMAGE_TAG}"
                }
            }
        }
        stage('Validation') {
            parallel {
                stage('Tests Catalogue') {
                    steps {
                        dir('services/catalogue') {
                            sh 'npm ci'
                            sh 'npm test -- --runInBand'
                        }
                    }
                }
                stage('Tests Panier') {
                    steps {
                        dir('services/panier') {
                            sh 'npm ci'
                            sh 'npm test -- --runInBand'
                        }
                    }
                }
                stage('Tests Commandes') {
                    steps {
                        dir('services/commandes') {
                            sh 'npm ci'
                            sh 'npm test -- --runInBand'
                        }
                    }
                }
                stage('Validation Frontend') {
                    steps {
                        sh 'test -f frontend/html/index.html'
                        sh 'test -f frontend/html/cart.html'
                        sh 'test -f frontend/html/history.html'
                        sh 'test -f frontend/nginx.conf'
                    }
                }
            }
        }

        stage('Compose validation') {
            steps {
                sh 'docker compose config -q'
            }
        }

        stage('Build images') {
            parallel {
                stage('Build Catalogue') {
                    steps { sh 'docker build -t "$CATALOGUE_IMAGE" services/catalogue' }
                }
                stage('Build Panier') {
                    steps { sh 'docker build -t "$PANIER_IMAGE" services/panier' }
                }
                stage('Build Commandes') {
                    steps { sh 'docker build -t "$COMMANDES_IMAGE" services/commandes' }
                }
                stage('Build Frontend') {
                    steps { sh 'docker build -t "$FRONTEND_IMAGE" frontend' }
                }
            }
        }

        stage('Publish images') {
            when { expression { params.PUSH_IMAGES } }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USERNAME',
                    passwordVariable: 'DOCKER_PASSWORD'
                )]) {
                    sh '''
                        echo "$DOCKER_PASSWORD" | docker login --username "$DOCKER_USERNAME" --password-stdin
                        docker push "$CATALOGUE_IMAGE"
                        docker push "$PANIER_IMAGE"
                        docker push "$COMMANDES_IMAGE"
                        docker push "$FRONTEND_IMAGE"
                        docker logout
                    '''
                }
            }
        }

        stage('Deploy Kubernetes') {
            when { expression { params.DEPLOY_K8S && params.PUSH_IMAGES } }
            steps {
                sh './scripts/deploy-all.sh'
                sh '''
                    kubectl -n shopflow set image deployment/catalogue catalogue="$CATALOGUE_IMAGE"
                    kubectl -n shopflow set image deployment/panier panier="$PANIER_IMAGE"
                    kubectl -n shopflow set image deployment/commandes commandes="$COMMANDES_IMAGE"
                    kubectl -n shopflow set image deployment/frontend frontend="$FRONTEND_IMAGE"
                    kubectl -n shopflow rollout status deployment/catalogue --timeout=180s
                    kubectl -n shopflow rollout status deployment/panier --timeout=180s
                    kubectl -n shopflow rollout status deployment/commandes --timeout=180s
                    kubectl -n shopflow rollout status deployment/frontend --timeout=180s
                '''
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
            cleanWs()
        }
        success {
            echo "Pipeline ShopFlow terminé avec le tag ${IMAGE_TAG}"
        }
    }
}
