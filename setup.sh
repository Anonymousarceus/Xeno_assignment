#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[SETUP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_requirements() {
    print_status "Checking requirements..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_warning "Docker is not installed. You'll need to set up PostgreSQL and Redis manually."
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_warning "Docker Compose is not installed. You'll need to set up services manually."
    fi
    
    print_success "Requirements check completed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    # Install root dependencies
    print_status "Installing workspace dependencies..."
    npm install
    
    # Install backend dependencies
    print_status "Installing backend dependencies..."
    cd backend
    npm install
    cd ..
    
    # Install frontend dependencies
    print_status "Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    
    print_success "Dependencies installed successfully"
}

# Setup environment files
setup_environment() {
    print_status "Setting up environment files..."
    
    # Backend environment
    if [ ! -f "backend/.env" ]; then
        cp backend/.env.example backend/.env
        print_success "Created backend/.env from example"
        print_warning "Please update backend/.env with your actual configuration"
    else
        print_warning "backend/.env already exists, skipping..."
    fi
    
    # Frontend environment
    if [ ! -f "frontend/.env.local" ]; then
        cp frontend/.env.local.example frontend/.env.local
        print_success "Created frontend/.env.local from example"
        print_warning "Please update frontend/.env.local with your actual configuration"
    else
        print_warning "frontend/.env.local already exists, skipping..."
    fi
}

# Setup database with Docker
setup_database_docker() {
    print_status "Setting up database with Docker..."
    
    if command -v docker-compose &> /dev/null; then
        # Start only database services
        docker-compose up -d postgres redis
        
        # Wait for services to be ready
        print_status "Waiting for database to be ready..."
        sleep 10
        
        # Run database migrations
        print_status "Running database migrations..."
        cd backend
        npx prisma migrate dev --name init
        
        # Seed the database
        print_status "Seeding database..."
        npm run db:seed
        
        cd ..
        print_success "Database setup completed with Docker"
    else
        print_error "Docker Compose not available. Please set up PostgreSQL and Redis manually."
        return 1
    fi
}

# Setup database manually (instructions)
setup_database_manual() {
    print_warning "Manual database setup required:"
    echo "1. Install and start PostgreSQL (version 14+)"
    echo "2. Create database: CREATE DATABASE xeno_db;"
    echo "3. Install and start Redis (version 6+)"
    echo "4. Update DATABASE_URL and REDIS_URL in backend/.env"
    echo "5. Run: cd backend && npx prisma migrate dev --name init"
    echo "6. Run: cd backend && npm run db:seed"
}

# Create logs directory
create_logs_directory() {
    print_status "Creating logs directory..."
    mkdir -p logs
    touch logs/.gitkeep
    print_success "Logs directory created"
}

# Build applications
build_applications() {
    print_status "Building applications..."
    
    # Build backend
    print_status "Building backend..."
    cd backend
    npm run build
    cd ..
    
    print_success "Applications built successfully"
}

# Main setup function
main() {
    echo "=========================================="
    echo "?? Xeno Platform Setup Script"
    echo "=========================================="
    
    check_requirements
    install_dependencies
    setup_environment
    create_logs_directory
    
    # Ask user about database setup
    echo ""
    read -p "Do you want to set up the database with Docker? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        setup_database_docker
    else
        setup_database_manual
    fi
    
    echo ""
    echo "=========================================="
    echo "? Setup Complete!"
    echo "=========================================="
    echo ""
    echo "Next steps:"
    echo "1. Update environment files with your actual configuration:"
    echo "   - backend/.env"
    echo "   - frontend/.env.local"
    echo ""
    echo "2. Start the development servers:"
    echo "   - Backend: cd backend && npm run dev"
    echo "   - Frontend: cd frontend && npm run dev"
    echo ""
    echo "3. Or use Docker Compose:"
    echo "   - docker-compose up"
    echo ""
    echo "4. Access the application:"
    echo "   - Frontend: http://localhost:3000"
    echo "   - Backend API: http://localhost:8000"
    echo "   - API Docs: http://localhost:8000/api/v1/docs"
    echo ""
    echo "Happy coding! ??"
}

# Run main function
main "$@"