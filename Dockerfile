# CEL Conformance Tests - Python Builder Container
# This container provides a consistent environment for converting CEL textproto files to JSON
FROM python:3.13-slim

LABEL description="Python environment for CEL conformance test textproto conversion"
LABEL version="1.0"

# Install system dependencies
RUN apt-get update && apt-get install -y \
    protobuf-compiler \
    git \
    jq \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Install Python dependencies
RUN pip install --no-cache-dir protobuf==4.25.1

# Verify installations
RUN python3 --version && \
    protoc --version && \
    jq --version && \
    python3 -c "import google.protobuf; print(f'protobuf: {google.protobuf.__version__}')"

# Set working directory
WORKDIR /workspace

# Default command shows available tools
CMD ["python3", "--version"]
