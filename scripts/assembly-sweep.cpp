// Detección geométrica local para assembly-sweep.mjs. Coordenadas en mm.
// Divide los triángulos por la mediana del eje largo y reutiliza cada árbol
// para todas las traslaciones. El barrido se detiene al primer cruce por par.
#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <map>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

using namespace std;

struct Point {
    double x, y, z;
    double operator[](int i) const { return i == 0 ? x : (i == 1 ? y : z); }
    Point operator+(Point p) const { return {x+p.x, y+p.y, z+p.z}; }
    Point operator-(Point p) const { return {x-p.x, y-p.y, z-p.z}; }
    Point operator*(double t) const { return {x*t, y*t, z*t}; }
    double dot(Point p) const { return x*p.x + y*p.y + z*p.z; }
    Point cross(Point p) const { return {y*p.z-z*p.y, z*p.x-x*p.z, x*p.y-y*p.x}; }
    Point unit() const { return *this * (1 / max(sqrt(dot(*this)), 1e-20)); }
};

struct Triangle {
    Point v[3], normal, center;
};

struct Node {
    double lo[3] = {1e9,1e9,1e9}, hi[3] = {-1e9,-1e9,-1e9};
    Triangle *start, *end;
    unique_ptr<Node> left, right;

    Node(Triangle *a, Triangle *b): start(a), end(b) {
        for (auto t = a; t < b; ++t) {
            for (auto p : t->v) {
                for (int i = 0; i < 3; ++i) {
                    lo[i] = min(lo[i], p[i]);
                    hi[i] = max(hi[i], p[i]);
                }
            }
        }
        if (b-a <= 5) return;
        int axis = 0;
        for (int i = 1; i < 3; ++i) if (hi[i]-lo[i] > hi[axis]-lo[axis]) axis = i;
        auto middle = a + (b-a)/2;
        nth_element(a, middle, b, [axis](const Triangle &u, const Triangle &v){
            return u.center[axis] < v.center[axis];
        });
        left = make_unique<Node>(a, middle);
        right = make_unique<Node>(middle, b);
    }
};

struct Shape {
    vector<Triangle> faces;
    unique_ptr<Node> root;
    Node &load(int id) {
        if (root) return *root;
        ifstream file(to_string(id)+".dat", ios::binary);
        Triangle t;
        static_assert(sizeof(t.v) == 9*sizeof(double));
        while (file.read(reinterpret_cast<char*>(t.v), sizeof(t.v))) {
            t.normal = (t.v[1]-t.v[0]).cross(t.v[2]-t.v[0]).unit();
            t.center = (t.v[0]+t.v[1]+t.v[2]) * (1./3.);
            faces.push_back(t);
        }
        if (faces.empty() || file.gcount() != 0) throw runtime_error("Geometría inválida");
        root = make_unique<Node>(faces.data(), faces.data()+faces.size());
        return *root;
    }
};

// Intersecar A con el plano de B y proyectar la cuerda sobre la recta común.
bool cut(const Triangle &a, const Triangle &b, Point delta, Point axis, double &lo, double &hi) {
    double gap[3];
    for (int i = 0; i < 3; ++i) gap[i] = (a.v[i]+delta-b.v[0]).dot(b.normal);
    if (*min_element(gap,gap+3) > -.25 || *max_element(gap,gap+3) < .25) return false;
    lo = 1e12;
    hi = -1e12;
    for (int i = 0; i < 3; ++i) {
        int j = (i+1)%3;
        if (gap[i]*gap[j] > 0 || gap[i] == gap[j]) continue;
        Point p = a.v[i] + (a.v[j]-a.v[i]) * (gap[i]/(gap[i]-gap[j]));
        double u = p.dot(axis);
        lo = min(lo,u);
        hi = max(hi,u);
    }
    return hi-lo >= 1;
}

bool crossing(const Triangle &a, const Triangle &b, Point delta) {
    if (abs(a.normal.dot(b.normal)) > .9659258263) return false; // 15 grados
    Point axis = a.normal.cross(b.normal).unit();
    double l,h,j,k;
    if (!cut(a,b,delta,axis,l,h) || !cut(b,a,delta*(-1),axis,j,k)) return false;
    double u = delta.dot(axis);
    return min(h+u,k)-max(l+u,j) >= 1;
}

bool overlap(const Node &a, const Node &b, Point delta) {
    for (int i = 0; i < 3; ++i)
        if (a.hi[i]+delta[i] < b.lo[i] || a.lo[i]+delta[i] > b.hi[i]) return false;
    if (a.left && (!b.left || a.end-a.start > b.end-b.start))
        return overlap(*a.left,b,delta) || overlap(*a.right,b,delta);
    if (b.left) return overlap(a,*b.left,delta) || overlap(a,*b.right,delta);
    for (auto i = a.start; i < a.end; ++i)
        for (auto j = b.start; j < b.end; ++j)
            if (crossing(*i,*j,delta)) return true;
    return false;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    map<int, Shape> shapes;
    int a, b;
    Point d;
    while (cin >> a >> b >> d.x >> d.y >> d.z)
        cout << overlap(shapes[a].load(a), shapes[b].load(b), d) << '\n';
}
