#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
#import <ImageIO/ImageIO.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#include <math.h>

static void savePNG(CGImageRef img, NSString *path) {
    NSURL *url = [NSURL fileURLWithPath:path];
    CGImageDestinationRef dest = CGImageDestinationCreateWithURL(
        (__bridge CFURLRef)url, (__bridge CFStringRef)UTTypePNG.identifier, 1, NULL);
    CGImageDestinationAddImage(dest, img, NULL);
    CGImageDestinationFinalize(dest);
    CFRelease(dest);
}

static CGContextRef makeCtx(int w, int h) {
    CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
    CGContextRef ctx = CGBitmapContextCreate(
        NULL, w, h, 8, w * 4, cs, kCGImageAlphaPremultipliedLast);
    CGColorSpaceRelease(cs);
    CGContextSetAllowsAntialiasing(ctx, true);
    CGContextSetShouldAntialias(ctx, true);
    CGContextTranslateCTM(ctx, 0, h);
    CGContextScaleCTM(ctx, 1, -1);
    return ctx;
}

static void strokePoly(CGContextRef ctx, const CGPoint *pts, int n) {
    CGContextBeginPath(ctx);
    CGContextMoveToPoint(ctx, pts[0].x, pts[0].y);
    for (int i = 1; i < n; i++) CGContextAddLineToPoint(ctx, pts[i].x, pts[i].y);
    CGContextStrokePath(ctx);
}

static void drawAntFrame(CGContextRef ctx, CGFloat frameSize, CGFloat angleDeg, CGFloat wave, CGFloat strokeScale) {
    CGFloat sc = frameSize / 64.0;
    CGContextSaveGState(ctx);
    CGContextScaleCTM(ctx, sc, sc);
    if (angleDeg != 0) {
        CGContextTranslateCTM(ctx, 32, 32);
        CGContextRotateCTM(ctx, angleDeg * M_PI / 180.0);
        CGContextTranslateCTM(ctx, -32, -32);
    }
    CGContextSetRGBStrokeColor(ctx, 0, 0, 0, 1);
    CGContextSetRGBFillColor(ctx, 0, 0, 0, 1);
    CGContextSetLineCap(ctx, kCGLineCapRound);
    CGContextSetLineJoin(ctx, kCGLineJoinRound);

    // h-patas-a (+14 deg)
    {
        CGContextSaveGState(ctx);
        CGContextTranslateCTM(ctx, 32, 26);
        CGContextRotateCTM(ctx, (14.0 * wave) * M_PI / 180.0);
        CGContextTranslateCTM(ctx, -32, -26);
        CGContextSetLineWidth(ctx, 2.0 * strokeScale);
        CGPoint p1[] = {{28,21},{18,15},{12.5,19}};
        CGPoint p2[] = {{28,31},{17,37},{13,45}};
        CGPoint p3[] = {{36,26},{48.5,26},{54.5,32}};
        strokePoly(ctx, p1, 3); strokePoly(ctx, p2, 3); strokePoly(ctx, p3, 3);
        CGContextRestoreGState(ctx);
    }
    // h-patas-b (-14 deg)
    {
        CGContextSaveGState(ctx);
        CGContextTranslateCTM(ctx, 32, 26);
        CGContextRotateCTM(ctx, (-14.0 * wave) * M_PI / 180.0);
        CGContextTranslateCTM(ctx, -32, -26);
        CGContextSetLineWidth(ctx, 2.0 * strokeScale);
        CGPoint p1[] = {{28,26},{15.5,26},{9.5,32}};
        CGPoint p2[] = {{36,21},{46,15},{51.5,19}};
        CGPoint p3[] = {{36,31},{47,37},{51,45}};
        strokePoly(ctx, p1, 3); strokePoly(ctx, p2, 3); strokePoly(ctx, p3, 3);
        CGContextRestoreGState(ctx);
    }
    // h-antenas (+7 deg)
    {
        CGContextSaveGState(ctx);
        CGContextTranslateCTM(ctx, 32, 26);
        CGContextRotateCTM(ctx, (7.0 * wave) * M_PI / 180.0);
        CGContextTranslateCTM(ctx, -32, -26);
        CGContextSetLineWidth(ctx, 2.0 * strokeScale);
        CGPoint p1[] = {{29.5,10},{24,4},{19.5,5.5}};
        CGPoint p2[] = {{34.5,10},{40,4},{44.5,5.5}};
        strokePoly(ctx, p1, 3); strokePoly(ctx, p2, 3);
        CGContextRestoreGState(ctx);
    }
    // Waist
    CGContextSetLineWidth(ctx, 2.4 * strokeScale);
    CGPoint waist[] = {{32,32.5},{32,37.5}};
    strokePoly(ctx, waist, 2);

    // Body ellipses
    CGContextFillEllipseInRect(ctx, CGRectMake(32-5.0, 14-4.4, 10.0, 8.8));
    CGContextFillEllipseInRect(ctx, CGRectMake(32-4.2, 26-6.0, 8.4, 12.0));
    CGContextFillEllipseInRect(ctx, CGRectMake(32-6.6, 46-8.2, 13.2, 16.4));

    CGContextRestoreGState(ctx);
}

static void genAnt(NSString *path, int frameSize, int frames, CGFloat angleDeg, CGFloat strokeScale) {
    CGContextRef ctx = makeCtx(frameSize * frames, frameSize);
    for (int i = 0; i < frames; i++) {
        CGFloat wave = sin((double)i / frames * M_PI * 2.0);
        CGContextSaveGState(ctx);
        CGContextTranslateCTM(ctx, i * frameSize, 0);
        drawAntFrame(ctx, frameSize, angleDeg, wave, strokeScale);
        CGContextRestoreGState(ctx);
    }
    CGImageRef img = CGBitmapContextCreateImage(ctx);
    savePNG(img, path);
    CGImageRelease(img);
    CGContextRelease(ctx);
}

typedef struct { double tam, x0, y0, dx, alto, caida, espera; } Grain;

static double nextRand(uint64_t *seed) {
    *seed = (*seed * 1103515245ULL + 12345ULL) & 0x7fffffffULL;
    return (double)(*seed) / (double)0x7fffffffULL;
}

static void genDirt(NSString *path) {
    int lado = 64, dpr = 2, cell = lado * dpr, saltos = 3, cuadros = 14;
    CGContextRef ctx = makeCtx(cell * cuadros, cell * saltos);
    for (int s = 0; s < saltos; s++) {
        uint64_t seed = (uint64_t)(s * 7919 + 13);
        int cuantos = 4 + (int)floor(nextRand(&seed) * 3.0);
        Grain granos[8];
        for (int g = 0; g < cuantos; g++) {
            granos[g].tam = 1.4 + nextRand(&seed) * 1.8;
            granos[g].x0 = (nextRand(&seed) - 0.5) * 6.0;
            granos[g].y0 = (nextRand(&seed) - 0.5) * 4.0;
            granos[g].dx = (nextRand(&seed) < 0.5 ? -1.0 : 1.0) * (5.0 + nextRand(&seed) * 13.0);
            granos[g].alto = -(5.0 + nextRand(&seed) * 9.0);
            granos[g].caida = 2.0 + nextRand(&seed) * 5.0;
            granos[g].espera = nextRand(&seed) * 0.12;
        }
        for (int f = 0; f < cuadros; f++) {
            double t = (double)f / (double)(cuadros - 1);
            CGContextSaveGState(ctx);
            CGContextTranslateCTM(ctx, f * cell, s * cell);
            CGContextScaleCTM(ctx, dpr, dpr);
            for (int i = 0; i < cuantos; i++) {
                Grain g = granos[i];
                double tg = (t - g.espera) / (1.0 - g.espera);
                if (tg <= 0 || tg >= 1) continue;
                double px, py, esc;
                if (tg < 0.42) {
                    double k = tg / 0.42;
                    px = g.dx * 0.55 * k; py = g.alto * k; esc = 1.0;
                } else {
                    double k2 = (tg - 0.42) / 0.58;
                    px = g.dx * 0.55 + g.dx * 0.45 * k2;
                    py = g.alto + (g.caida - g.alto) * k2;
                    esc = 1.0 - 0.3 * k2;
                }
                double op = tg < 0.1 ? tg / 0.1 : (tg < 0.42 ? 1.0 : 1.0 - (tg - 0.42) / 0.58);
                double r = g.tam * esc / 2.0;
                if (r <= 0.05) continue;
                if (op < 0) op = 0;
                if (op > 1) op = 1;
                CGContextSetRGBFillColor(ctx, 84.0/255.0, 84.0/255.0, 84.0/255.0, op);
                double cx = lado / 2.0 + g.x0 + px;
                double cy = lado / 2.0 + g.y0 + py;
                CGContextFillEllipseInRect(ctx, CGRectMake(cx - r, cy - r, r * 2.0, r * 2.0));
            }
            CGContextRestoreGState(ctx);
        }
    }
    CGImageRef img = CGBitmapContextCreateImage(ctx);
    savePNG(img, path);
    CGImageRelease(img);
    CGContextRelease(ctx);
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSString *root = argc > 1 ? [NSString stringWithUTF8String:argv[1]] : @".";
        genAnt([root stringByAppendingPathComponent:@"assets/img/sprite-hormiga-cursor.png"], 64, 8, -28.0, 1.0);
        genAnt([root stringByAppendingPathComponent:@"assets/img/sprite-hormiga-recta.png"], 40, 8, 0.0, 1.5);
        genDirt([root stringByAppendingPathComponent:@"assets/img/sprite-tierra.png"]);
        printf("Sprites generated successfully.\n");
    }
    return 0;
}
