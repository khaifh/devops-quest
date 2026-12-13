pipeline {
    agent any

    environment {
        IMAGE = "devops-quest:${env.BUILD_NUMBER}"
    }

    stages {
        stage('Test') {
            steps { sh 'npm test' }
        }
        stage('Build image') {
            steps { sh 'docker build -t "$IMAGE" .' }
        }
        stage('Smoke test') {
            steps {
                sh '''
                    docker run -d --name quest-smoke "$IMAGE"
                    sleep 3
                    docker exec quest-smoke wget -qO- http://127.0.0.1:8080/healthz
                '''
            }
            post {
                always { sh 'docker rm -f quest-smoke || true' }
            }
        }
    }
}
